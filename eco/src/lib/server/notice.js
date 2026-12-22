import { addEntry, STRAPI_URL } from './strapi';
import { sendTelegramMessage } from './telegram';

/** Orders and workshop registrations are kept together, in the list Barbi already follows. */
const COLLECTION = 'hazmanas';
const LIST = `${STRAPI_URL}/admin/content-manager/collectionType/api::hazmana.hazmana?page=1&pageSize=10&sort=id:DESC`;

/**
 * Keeps what a customer sent in Strapi and tells Barbi about it in Telegram. Each of the
 * two is tried whatever happens to the other: a message that was not saved still reaches
 * her, and it says so. Tells whether at least one of them worked.
 *
 * @param {Record<string, unknown>} entry  the fields for Strapi. Leave out what was not
 *   filled in: Strapi refuses the whole entry when its email is an empty text.
 * @param {() => Promise<string[]> | string[]} describe  the lines of the message
 */
export async function deliver(entry, describe) {
	const [saved, lines] = await Promise.all([
		addEntry(COLLECTION, entry).then(
			() => true,
			(error) => {
				console.error('Not saved in Strapi.', error);
				return false;
			}
		),
		describe()
	]);
	const told = await sendTelegramMessage(
		[
			...lines,
			'',
			saved
				? `כדאי להיכנס ולבדוק בלינק ${LIST}`
				: '⚠️ הפרטים לא נשמרו באתר. כדאי לשמור את ההודעה הזו.'
		].join('\n')
	);
	return saved || told;
}
