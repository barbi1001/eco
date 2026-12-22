<script module>
	const font = "font-family:Heebo,'Segoe UI',Arial,sans-serif;";
	export const paragraph = `${font}margin:0 0 16px;font-size:17px;line-height:1.55;color:#5c0a30;`;
</script>

<script>
	/**
	 * What every email of the shop looks like, in the pink and gold of the boutique: the
	 * sign, a heading, a greeting, the content, a button to WhatsApp and the reason it came.
	 *
	 * Mail programs drop style sheets, and some drop `<html>` as well, so every element
	 * carries its own style and the direction is repeated on the tables.
	 */
	import { Head, Html, Preview } from 'svelty-email';

	/**
	 * @type {{ title: string, preview: string, heading: string, greeting: string,
	 *   chat: string, reason: string, children: import('svelte').Snippet }}
	 */
	let { title, preview, heading, greeting, chat, reason, children } = $props();
</script>

<Html lang="he" dir="rtl">
	<Head>
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="color-scheme" content="light" />
		<title>{title}</title>
	</Head>
	<body style="margin:0;padding:0;background-color:#ffd9e6;">
		<Preview {preview} />
		<table
			role="presentation"
			dir="rtl"
			width="100%"
			cellpadding="0"
			cellspacing="0"
			border="0"
			style="direction:rtl;background-color:#ffd9e6;"
		>
			<tbody>
				<tr>
					<td align="center" style="padding:28px 12px;">
						<table
							role="presentation"
							dir="rtl"
							width="100%"
							cellpadding="0"
							cellspacing="0"
							border="0"
							style="direction:rtl;max-width:540px;border:2px solid #d9ae4e;border-radius:18px;border-collapse:separate;overflow:hidden;background-color:#fff8fb;"
						>
							<tbody>
								<tr>
									<td
										align="center"
										style="padding:24px 20px 20px;background-color:#c2185b;background-image:linear-gradient(180deg,#d52474,#aa1f5d);border-bottom:2px solid #d9ae4e;"
									>
										<div
											dir="ltr"
											style="font-family:Georgia,'Times New Roman',serif;font-size:42px;font-weight:700;line-height:1;letter-spacing:2px;color:#f8dc8c;"
										>
											BarB
										</div>
										<div
											style="{font}padding-top:8px;font-size:15px;line-height:1.3;color:#fff6d5;"
										>
											עיצוב אישי ואומנות
										</div>
									</td>
								</tr>
								<tr>
									<td align="right" style="padding:26px 24px 28px;text-align:right;">
										<h1
											style="{font}margin:0 0 10px;font-size:28px;font-weight:700;line-height:1.25;color:#6e0f3a;"
										>
											{heading}
										</h1>
										<p style={paragraph}>{greeting}</p>

										{@render children()}

										<table
											role="presentation"
											align="center"
											cellpadding="0"
											cellspacing="0"
											border="0"
											style="margin:22px auto 0;"
										>
											<tbody>
												<tr>
													<td
														align="center"
														bgcolor="#f3dc8c"
														style="border:2px solid #bf953f;border-radius:999px;background-color:#f3dc8c;background-image:linear-gradient(180deg,#fcf6ba,#f3dc8c 55%,#e2be5b);"
													>
														<a
															href={chat}
															target="_blank"
															rel="noopener noreferrer"
															style="{font}display:inline-block;padding:13px 28px;font-size:18px;font-weight:700;line-height:1.2;color:#6e0f3a;text-decoration:none;"
														>
															לתאם פרטים בוואטסאפ
														</a>
													</td>
												</tr>
											</tbody>
										</table>
									</td>
								</tr>
							</tbody>
						</table>
						<p
							style="{font}max-width:480px;margin:18px auto 0;font-size:13px;line-height:1.5;text-align:center;color:#7a2a4c;"
						>
							{reason}
						</p>
					</td>
				</tr>
			</tbody>
		</table>
	</body>
</Html>
