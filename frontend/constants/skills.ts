import { Ionicons } from '@expo/vector-icons';

/**
 * The only skill categories in the app: IT skills.
 * Keep this list the same as IT_CATEGORIES in backend/src/lib.ts
 * and the categories in backend/database/migrations/002_it_only.sql.
 */
export const IT_CATEGORIES: { label: string; icon: keyof typeof Ionicons.glyphMap; example: string }[] = [
  { label: 'Programming', icon: 'code-slash', example: 'Python' },
  { label: 'Web Development', icon: 'globe-outline', example: 'React' },
  { label: 'Mobile Development', icon: 'phone-portrait-outline', example: 'React Native' },
  { label: 'Data & AI', icon: 'analytics', example: 'Machine Learning' },
  { label: 'Databases', icon: 'server-outline', example: 'SQL' },
  { label: 'Cybersecurity', icon: 'shield-checkmark-outline', example: 'Ethical Hacking' },
  { label: 'Cloud & DevOps', icon: 'cloud-outline', example: 'AWS' },
  { label: 'Networking', icon: 'git-network-outline', example: 'Cisco CCNA' },
  { label: 'UI/UX Design', icon: 'color-palette-outline', example: 'Figma' },
  { label: 'IT Support', icon: 'construct-outline', example: 'Computer Repair' },
];
