import { writable, derived, get } from 'svelte/store';
import { browser } from '$app/environment';
import {
  DesignStep,
  type JewelryTemplate,
  type JewelryComponent,
  type DesignState,
  type ComponentPlacement,
  type BraceletConfiguration,
  type ComponentType,
  type SizeCategory
} from '$lib/types/jewelry';
import { isLetterBeadComponent } from '$lib/utils/jewelryHelpers';
import {
  beadBeside,
  beadSpace,
  fitsAt,
  isBracelet,
  isExtraSlot,
  overflowing,
  withAll,
  withLetters
} from '$lib/utils/jewelLayout';
import { beadLetter, readsFromLeft } from '$lib/utils/jewelSamples';
import { SAVED_DESIGN, SAVED_FOR_HOURS } from '$lib/utils/designMemory';
import { templatesApi } from '$lib/api/strapiClient';

export interface DesignerNotice {
  level: 'warning' | 'error' | 'info';
  message: string;
}

export interface RestoreResult {
  restored: boolean;
  /** Placements dropped because the position or component no longer exists. */
  droppedCount?: number;
}

/** Bumped to 2.0: saved payloads now hold a template id, not the whole template. */
const SAVE_VERSION = '2.0';
const SUPPORTED_SAVE_VERSIONS = ['1.0', '1.1', '2.0'];

let noticeTimeout: ReturnType<typeof setTimeout> | null = null;

/** Beads that a name took the place of. They come back when it gets shorter. */
let underLetters = new Map<string, JewelryComponent>();

// Current step in the design process
export const currentStep = writable<DesignStep>(DesignStep.WELCOME);

// Available templates from Strapi
export const availableTemplates = writable<JewelryTemplate[]>([]);

// Available components from Strapi
export const availableComponents = writable<JewelryComponent[]>([]);

// Currently selected template
export const selectedTemplate = writable<JewelryTemplate | null>(null);

// Current design state
export const designState = writable<DesignState>({
  templateId: '',
  selectedComponents: new Map(),
  totalPrice: 0,
  designData: {
    templateId: '',
    components: [],
    timestamp: new Date()
  }
});

// Bracelet-specific state
export const braceletConfiguration = writable<BraceletConfiguration | null>(null);

// What just happened, said inline next to the design
export const designerNotice = writable<DesignerNotice | null>(null);

/** True when the last auto-save failed (quota exceeded, storage blocked, …). */
export const saveFailed = writable<boolean>(false);

// Derived stores for computed values
export const totalPrice = derived(
  [selectedTemplate, designState],
  ([$selectedTemplate, $designState]) => {
    if (!$selectedTemplate) return 0;
    
    let total = $selectedTemplate.basePrice;
    $designState.selectedComponents.forEach((component) => {
      total += component.price;
    });
    
    return total;
  }
);

export const isDesignComplete = derived(
  [selectedTemplate, designState],
  ([$selectedTemplate, $designState]) => {
    if (!$selectedTemplate) return false;
    
    // Check if all required positions have components
    const requiredPositions = $selectedTemplate.positions.filter(pos => pos.required);
    const filledPositions = $designState.designData.components.map(c => c.positionId);
    
    return requiredPositions.every(pos => filledPositions.includes(pos.id));
  }
);

type Placed = Map<string, JewelryComponent>;

/** Replaces everything that is on the jewel, and keeps the configuration for the order in step. */
const setPlaced = (placed: Placed) => {
  designState.update((state) => ({
    ...state,
    selectedComponents: placed,
    designData: {
      ...state.designData,
      components: [...placed].map(([positionId, { id }]) => ({ positionId, componentId: id })),
      braceletData: get(braceletConfiguration) ?? undefined,
      timestamp: new Date()
    }
  }));
};

const wristNow = () => get(braceletConfiguration)?.wristCircumference ?? 17;

/** The most letters that fit around a wrist */
export const roomForLetters = (wrist: number) => Math.min(20, Math.floor(beadSpace(wrist) / 0.7));

const FULL = 'הצמיד מלא. אפשר להחליף חרוז שכבר מונח, או לבחור מידה גדולה יותר';

// Actions for managing the design process
export const jewelryDesignerActions = {
  // Navigation actions
  setStep: (step: DesignStep) => {
    currentStep.set(step);
  },

  // Template actions
  selectTemplate: (template: JewelryTemplate) => {
    const before = get(selectedTemplate);
    selectedTemplate.set(template);
    // What was chosen for one bracelet goes on to another one; nothing else has a place there.
    const goesOn = Boolean(before && isBracelet(before) && isBracelet(template));
    const known = new Set(template.positions.map(({ id }) => id));
    const placed = new Map(
      [...get(designState).selectedComponents].filter(
        ([id]) => before?.id === template.id || (goesOn && (known.has(id) || isExtraSlot(id)))
      )
    );
    designState.update(state => ({
      ...state,
      templateId: template.id,
      designData: { ...state.designData, templateId: template.id }
    }));
    setPlaced(placed);
    if (goesOn && get(braceletConfiguration)) return;
    underLetters = new Map();

    // Initialize bracelet configuration if template is a bracelet
    if (isBracelet(template)) {
      braceletConfiguration.set({
        wristCircumference: 17, // Default size
        customText: '',
        calculatedBeadCount: 0,
        letterBeadPositions: []
      });
    } else {
      braceletConfiguration.set(null);
    }
  },

  // Component actions
  /** Puts a component in its place. Gives false, and says why, when there is no room for it. */
  addComponentToPosition: (positionId: string, component: JewelryComponent): boolean => {
    const template = get(selectedTemplate);
    const placed = get(designState).selectedComponents;
    if (template && isBracelet(template) && !fitsAt(placed, positionId, component, wristNow())) {
      jewelryDesignerActions.setNotice({ level: 'warning', message: FULL });
      return false;
    }
    jewelryDesignerActions.clearNotice();
    underLetters.delete(positionId);
    setPlaced(new Map(placed).set(positionId, component));
    return true;
  },

  /** Puts a bead in every empty place, as far as there is room. */
  fillWith: (component: JewelryComponent) => {
    const template = get(selectedTemplate);
    if (!template) return;
    jewelryDesignerActions.clearNotice();
    setPlaced(withAll(template, get(designState).selectedComponents, wristNow(), component));
  },

  /** Takes everything off, the name included. */
  clearAll: () => {
    underLetters = new Map();
    jewelryDesignerActions.clearNotice();
    braceletConfiguration.update((config) => config && { ...config, customText: '' });
    setPlaced(new Map());
  },

  // Auto-populate empty required positions with white-pearl defaults.
  // Picks the cheapest white/pearl component that matches each position's type & size,
  // and only fills positions that are currently empty (preserves user choices and recovered sessions).
  autoPopulateWithDefaults: () => {
    const template = get(selectedTemplate);
    const components = get(availableComponents);
    if (!template || components.length === 0) return;

    const isWhitePearl = (c: JewelryComponent) => {
      const color = (c.color || '').toLowerCase();
      const material = (c.material || '').toLowerCase();
      const isWhite = color.includes('white') || c.color?.includes('לבן');
      const isPearl = material.includes('pearl') || c.material?.includes('פנינה');
      return (isWhite || isPearl) && !c.isLetterBead && c.isActive;
    };

    const pickDefault = (type: ComponentType, size: SizeCategory) => {
      const candidates = components.filter(
        (c) => c.type === type && c.compatibleSizes.includes(size) && c.isActive && !c.isLetterBead
      );
      const whitePearl = candidates.find(isWhitePearl);
      if (whitePearl) return whitePearl;
      const heart = candidates.find((c) => c.type !== 'bead' && c.name.includes('לב'));
      if (heart) return heart;
      // Fallback: any pearl, then any matching component (sorted by price).
      const pearls = candidates.filter((c) => (c.material || '').toLowerCase().includes('pearl'));
      const pool = pearls.length > 0 ? pearls : candidates;
      return pool.sort((a, b) => a.price - b.price)[0];
    };

    designState.update((state) => {
      const newSelectedComponents = new Map(state.selectedComponents);
      const newComponents = [...state.designData.components];
      let added = false;

      template.positions.forEach((position) => {
        if (!position.required) return;
        if (newSelectedComponents.has(position.id)) return;
        const defaultComp = pickDefault(position.type, position.size);
        if (!defaultComp) return;
        newSelectedComponents.set(position.id, defaultComp);
        newComponents.push({ positionId: position.id, componentId: defaultComp.id });
        added = true;
      });

      if (!added) return state;

      return {
        ...state,
        selectedComponents: newSelectedComponents,
        designData: {
          ...state.designData,
          components: newComponents,
          timestamp: new Date()
        }
      };
    });
  },

  removeComponentFromPosition: (positionId: string) => {
    const placed = new Map(get(designState).selectedComponents);
    placed.delete(positionId);
    setPlaced(placed);
  },

  // Bracelet-specific actions
  /** Beads that no longer fit come off next to the clasp, where they are missed the least. */
  updateWristSize: (wristCircumference: number) => {
    const template = get(selectedTemplate);
    if (!template) return;
    braceletConfiguration.update((config) => ({
      customText: '',
      calculatedBeadCount: 0,
      letterBeadPositions: [],
      ...config,
      wristCircumference
    }));
    const text = get(braceletConfiguration)?.customText ?? '';
    const room = roomForLetters(wristCircumference);
    if (text.length > room) jewelryDesignerActions.writeName(text.slice(0, room));

    const placed = new Map(get(designState).selectedComponents);
    const removed = overflowing(template, placed, wristCircumference);
    removed.forEach((id) => placed.delete(id));
    braceletConfiguration.update(
      (config) =>
        config && {
          ...config,
          calculatedBeadCount: [...placed.values()].filter(({ type }) => type === 'bead').length
        }
    );
    setPlaced(placed);
    if (removed.length) {
      jewelryDesignerActions.setNotice({
        level: 'info',
        message:
          removed.length === 1
            ? 'חרוז אחד ליד הסוגר ירד, כדי שהצמיד יתאים למידה'
            : `${removed.length === 2 ? 'שני' : removed.length} חרוזים ליד הסוגר ירדו, כדי שהצמיד יתאים למידה`
      });
    }
  },

  /**
   * Strings a name in letter beads in the middle of the bracelet, instead of the one that is
   * there. An empty text takes it off. Gives the letters that have no bead.
   */
  writeName: (text: string): string[] => {
    const template = get(selectedTemplate);
    if (!template || !isBracelet(template) || !get(braceletConfiguration)) return [];
    const beads = new Map(
      get(availableComponents)
        .filter((component) => isLetterBeadComponent(component) && component.isActive)
        .map((component) => [component.letterValue ?? component.name[0].toLowerCase(), component])
    );
    const letters = [...text.trim()].map((letter) =>
      letter === ' ' ? null : beads.get(beadLetter(letter))
    );
    const missing = [...text.trim()].filter((_, i) => letters[i] === undefined);

    const bare: Placed = new Map();
    for (const [id, component] of get(designState).selectedComponents) {
      if (!isLetterBeadComponent(component)) bare.set(id, component);
      else if (underLetters.has(id)) bare.set(id, underLetters.get(id)!);
    }
    const known = letters.filter((letter) => letter !== undefined);
    const placed = withLetters(template, bare, wristNow(), known, readsFromLeft(text));
    underLetters = new Map([...bare].filter(([id]) => isLetterBeadComponent(placed.get(id))));
    // Where a longer name was and nothing had been before, the beads next to it go on.
    for (const [id, component] of get(designState).selectedComponents) {
      if (!isLetterBeadComponent(component) || placed.has(id)) continue;
      const next = beadBeside(template, placed, id);
      if (next && fitsAt(placed, id, next, wristNow())) placed.set(id, next);
    }

    braceletConfiguration.update((config) => config && { ...config, customText: text });
    setPlaced(placed);
    return missing;
  },

  // Reset actions
  resetDesign: () => {
    selectedTemplate.set(null);
    braceletConfiguration.set(null);
    designState.set({
      templateId: '',
      selectedComponents: new Map(),
      totalPrice: 0,
      designData: {
        templateId: '',
        components: [],
        timestamp: new Date()
      }
    });
    currentStep.set(DesignStep.WELCOME);
  },

  // Soft, inline feedback. Auto-dismisses so it never sticks around.
  setNotice: (notice: DesignerNotice) => {
    designerNotice.set(notice);
    if (noticeTimeout) clearTimeout(noticeTimeout);
    noticeTimeout = setTimeout(
      () => designerNotice.set(null),
      notice.level === 'error' ? 6000 : 4000
    );
  },

  clearNotice: () => {
    if (noticeTimeout) clearTimeout(noticeTimeout);
    designerNotice.set(null);
  },

  // Local storage persistence
  saveToLocalStorage: () => {
    if (!browser) return;

    try {
      const state = get(designState);
      const template = get(selectedTemplate);
      const step = get(currentStep);
      const braceletConfig = get(braceletConfiguration);

      // Only save if there's meaningful data. A design that was ordered is done with.
      if ((!template && state.selectedComponents.size === 0) || step === DesignStep.SUCCESS) {
        return;
      }

      // `previewImage` is a 2x PNG data URL — easily hundreds of KB. Persisting it
      // blew through the ~5MB localStorage quota, the write threw, and auto-save
      // silently stopped working from the moment the preview was generated. It is
      // regenerated on demand, so it is never persisted.
      const { previewImage: _previewImage, ...persistableState } = state;

      const saveData = {
        version: SAVE_VERSION,
        designState: {
          ...persistableState,
          selectedComponents: Array.from(state.selectedComponents.entries()),
          designData: {
            ...state.designData,
            timestamp: state.designData.timestamp.toISOString()
          }
        },
        // Only the id: the full template (prices, positions) went stale as soon as
        // it changed in Strapi, and the customer would then order at the old price.
        selectedTemplateId: template?.id ?? null,
        currentStep: step,
        braceletConfiguration: braceletConfig,
        timestamp: new Date().toISOString()
      };

      localStorage.setItem(SAVED_DESIGN, JSON.stringify(saveData));
      saveFailed.set(false);
    } catch (error) {
      console.error('Failed to save to localStorage:', error);
      // Surface it: "your design is saved" silently becoming false is worse than
      // saying so.
      saveFailed.set(true);
    }
  },

  /**
   * Restores a saved design.
   *
   * Async because the template is re-fetched from Strapi by id instead of being
   * restored from the browser copy — a stored template carried stale prices and
   * positions, so a customer returning an hour later could order at the old price.
   * Components that no longer exist in the catalogue are dropped, and the caller
   * is told about it so it can say something.
   */
  loadFromLocalStorage: async (): Promise<RestoreResult> => {
    if (!browser) return { restored: false };

    const discard = () => {
      localStorage.removeItem(SAVED_DESIGN);
    };

    try {
      const saved = localStorage.getItem(SAVED_DESIGN);
      if (!saved) return { restored: false };

      const saveData = JSON.parse(saved);

      if (!saveData.version || !SUPPORTED_SAVE_VERSIONS.includes(saveData.version)) {
        console.warn('Incompatible save data version, clearing...');
        discard();
        return { restored: false };
      }

      const savedTime = new Date(saveData.timestamp);
      const hoursDiff = (Date.now() - savedTime.getTime()) / (1000 * 60 * 60);

      if (hoursDiff > SAVED_FOR_HOURS) {
        discard();
        return { restored: false };
      }

      // Re-fetch the template so prices and positions are current.
      // `selectedTemplate` (the full object) is the pre-2.0 format.
      const templateId: string | null =
        saveData.selectedTemplateId ?? saveData.selectedTemplate?.id ?? null;

      let template: JewelryTemplate | null = null;
      if (templateId) {
        try {
          template = await templatesApi.getById(templateId);
        } catch (error) {
          console.error('Could not re-fetch the saved template:', error);
          discard();
          return { restored: false };
        }
      }

      if (!template) {
        discard();
        return { restored: false };
      }

      // Drop placements whose component or position no longer exists.
      const validPositionIds = new Set(template.positions.map((p) => p.id));
      const savedEntries: Array<[string, JewelryComponent]> =
        saveData.designState?.selectedComponents ?? [];

      const keptEntries = savedEntries.filter(
        ([positionId, component]) =>
          (validPositionIds.has(positionId) || (template.isBracelet && isExtraSlot(positionId))) &&
          component?.id
      );
      const droppedCount = savedEntries.length - keptEntries.length;

      selectedTemplate.set(template);

      if (saveData.designState) {
        const keptPositionIds = new Set(keptEntries.map(([positionId]) => positionId));
        designState.set({
          ...saveData.designState,
          previewImage: undefined,
          templateId: template.id,
          selectedComponents: new Map(keptEntries),
          designData: {
            ...saveData.designState.designData,
            templateId: template.id,
            components: (saveData.designState.designData?.components ?? []).filter(
              (c: ComponentPlacement) => keptPositionIds.has(c.positionId)
            ),
            timestamp: new Date(saveData.designState.designData.timestamp)
          }
        });
      }

      if (saveData.braceletConfiguration) {
        braceletConfiguration.set(saveData.braceletConfiguration);
      }

      // Never restore into SUCCESS — that order is already sent. The order form opens over the
      // page, so a customer who comes back sees her design first.
      if (saveData.currentStep && saveData.currentStep !== DesignStep.SUCCESS) {
        currentStep.set(
          saveData.currentStep === DesignStep.ORDER ? DesignStep.PREVIEW : saveData.currentStep
        );
      }


      return { restored: true, droppedCount };
    } catch (error) {
      console.error('Failed to load from localStorage:', error);
      discard();
      return { restored: false };
    }
  },

  clearLocalStorage: () => {
    if (!browser) return;
    try {
      localStorage.removeItem(SAVED_DESIGN);
    } catch (error) {
      console.error('Failed to clear localStorage:', error);
    }
  },
};

// Auto-save functionality with debouncing.
// Guarded on `browser`: these subscriptions fire once at module init, which also
// happens during SSR, where there is no localStorage to write to.
let saveTimeout: ReturnType<typeof setTimeout> | null = null;

const autoSave = () => {
  if (!browser) return;
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    jewelryDesignerActions.saveToLocalStorage();
  }, 1000);
};

if (browser) {
  designState.subscribe(autoSave);
  selectedTemplate.subscribe(autoSave);
  currentStep.subscribe(autoSave);
  braceletConfiguration.subscribe(autoSave);
}
