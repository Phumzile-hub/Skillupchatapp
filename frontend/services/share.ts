import * as Linking from 'expo-linking';
import { Platform, Share } from 'react-native';
import { notify } from './dialog';

export async function shareDeepLink(path: string, message: string, title: string) {
  const url = Linking.createURL(path);
  if (Platform.OS === 'web') {
    // Use the browser's share sheet when it has one, otherwise copy the link.
    const nav: any = typeof navigator !== 'undefined' ? navigator : null;
    if (nav?.share) {
      try { await nav.share({ title, text: message, url }); return; } catch (e: any) { if (e?.name === 'AbortError') return; }
    }
    try {
      await nav.clipboard.writeText(`${message}
${url}`);
      notify('Link copied', 'Paste it anywhere to share.');
    } catch {
      // Clipboard blocked: show the link so it can be copied by hand.
      notify(title, `Copy this link:
${url}`);
    }
    return;
  }
  await Share.share({ message: `${message}\n${url}`, title }, { dialogTitle: title });
}

export const shareProfile = (userId: string, fullName: string) =>
  shareDeepLink(`/users/${userId}`, `Check out ${fullName} on Skill Up Chat`, 'Share profile');

export const shareSkill = (userId: string, skillName: string) =>
  shareDeepLink(`/users/${userId}`, `Someone teaches ${skillName} on Skill Up Chat`, 'Share skill');

export const shareAgreement = (agreementId: string) =>
  shareDeepLink(`/agreements/${agreementId}`, 'View this Skill Up Chat agreement', 'Share agreement');
