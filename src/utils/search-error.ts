import type { Language } from '@/constants/translations';

/** Translate known service failures; never guess a cause for an unknown error. */
export function explainSearchError(error: unknown, language: Language): string {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const choose = (nl: string, en: string) => language === 'nl' ? nl : en;
  if (/session expired|log in|HTTP 401/i.test(message)) return choose(
    'Je bent niet meer aangemeld of je sessie is verlopen. Log opnieuw in om muziek te zoeken.',
    'You are signed out or your session has expired. Log in again to search music.');
  if (/not configured|configuration is missing|SPOTIFY_MARKET|server credentials/i.test(message)) return choose(
    'De Spotify-koppeling is niet correct ingesteld op de server. De beheerder moet de instellingen herstellen; opnieuw zoeken lost dit niet op.',
    'The Spotify connection is not configured correctly on the server. The app administrator needs to fix the settings; retrying will not fix this.');
  if (/not deployed|HTTP 404/i.test(message)) return choose(
    'De muziekzoekdienst is niet gevonden op de server. De beheerder moet de zoekdienst beschikbaar maken.',
    'The music search service was not found on the server. The app administrator needs to make it available.');
  if (/denied access|HTTP 403/i.test(message)) {
    const detail = message.startsWith('Spotify denied access: ') ? message.slice('Spotify denied access: '.length) : '';
    return choose(
      'Spotify weigert toegang tot muziek zoeken. De beheerder moet de toegang van de Spotify-koppeling controleren.',
      'Spotify refused access to music search. The app administrator needs to check the Spotify connection’s access.') + (detail ? ` Spotify: ${detail}` : '');
  }
  if (/busy|HTTP 429/i.test(message)) {
    const seconds = message.match(/in (\d+) seconds/)?.[1];
    return choose(
      `Spotify ontvangt te veel aanvragen.${seconds ? ` Wacht ${seconds} seconden` : ' Wacht even'} en probeer opnieuw.`,
      `Spotify is receiving too many requests.${seconds ? ` Wait ${seconds} seconds` : ' Wait a moment'} and try again.`);
  }
  if (/timed out|timeout|HTTP 504/i.test(message)) return choose(
    'De zoekdienst antwoordde niet op tijd. Probeer opnieuw; de dienst of verbinding kan tijdelijk traag zijn.',
    'The search service did not respond in time. Try again; the service or connection may be temporarily slow.');
  if (/reach|network|fetch|connection/i.test(message)) return choose(
    'De app kan de muziekzoekdienst niet bereiken. Controleer je internetverbinding en probeer opnieuw. Werkt je internet wel, dan kan de zoekdienst onbereikbaar zijn.',
    'The app cannot reach the music search service. Check your internet connection and try again. If your connection works, the service may be unreachable.');
  if (/invalid.*response|unexpected response|invalid_json/i.test(message)) return choose(
    'De zoekdienst stuurde een antwoord dat de app niet kan lezen. Probeer opnieuw. Blijft dit gebeuren, dan moet de beheerder de koppeling controleren.',
    'The search service sent a response the app cannot read. Try again. If this keeps happening, the administrator needs to check the connection.');
  if (/HTTP 400|1–200|Invalid request|Request is too large/i.test(message)) return choose(
    'De zoekdienst heeft de zoekopdracht geweigerd. Gebruik een zoekterm van 1 tot 200 tekens en probeer opnieuw.',
    'The search service rejected the request. Use a search term of 1 to 200 characters and try again.');
  if (/temporarily unavailable|HTTP 5\d\d|could not load|Music service failed/i.test(message)) return choose(
    'De muziekzoekdienst meldt een serverfout. Probeer het later opnieuw. Blijft dit gebeuren, meld het aan de beheerder.',
    'The music search service reported a server error. Try again later. If it persists, contact the app administrator.');
  return choose(
    'Zoeken is mislukt, maar de zoekdienst gaf geen herkenbare oorzaak door. Probeer opnieuw. Blijft het probleem bestaan, meld het aan de beheerder.',
    'Search failed, but the service did not provide a recognizable cause. Try again. If the problem persists, contact the app administrator.');
}
