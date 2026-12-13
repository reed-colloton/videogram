// Route explicit display requests before requesting speech. Ambiguous follow-ups
// ("show me that") still need conversational context.
export function pictureOnly(text: string) {
  const prompt = text
    .trim()
    .replace(/[?.!]+$/, '')
    .replace(/^(?:please |can you |could you )+/i, '');
  const match =
    /^what (?:does|do) (.+?) look like$/i.exec(prompt) ??
    /^(?:just )?(?:show(?: me)?|draw|display|picture of|image of) (.+)$/i.exec(
      prompt,
    );
  if (!match || /\b(?:explain|tell|why|describe|how|say)\b/i.test(prompt))
    return;
  return match[1]
    .replace(/^(?:(?:a|an|the) )?(?:(?:picture|image|photo) of )?/i, '')
    .trim();
}

export function localArt(subject: string) {
  if (
    /^(?:(?:a|an|the|ripe|red|fresh|single|shiny|whole|realistic) )*apple(?: with (?:a )?(?:green )?leaf)?[.!]?$/i.test(
      subject,
    )
  )
    return '/demo/apple.webp';
  if (/^(?:(?:a|the|pair of|polarized|black) )*sunglasses[.!]?$/i.test(subject))
    return '/demo/sunglasses.webp';
  if (/^(?:(?:a|the|gps) )*(?:satellite|gps)[.!]?$/i.test(subject))
    return '/demo/gps.webp';
}
export function weatherCity(text: string) {
  if (!/\b(?:weather|forecast|temperature)\b/i.test(text)) return;
  const match =
    /\b(?:in|for|at) (.+?)(?: (?:today|tomorrow|now|this morning|right now))?[?!.]*$/i.exec(
      text,
    );
  if (
    match &&
    !/^(today|tomorrow|today’s weather|this week|the weekend)$/i.test(match[1])
  )
    return match[1];
  const city = /^([\p{L} .'-]+) (?:weather|forecast)[?!.]*$/iu.exec(text)?.[1];
  return city &&
    !/\b(?:my|the|show|is|what|today|tomorrow|check|your|a|local|weather|day|give|tell)\b/i.test(
      city,
    )
    ? city
    : '';
}
