export interface User {
  user_id: string;
  email: string;
  full_name: string;
  bio?: string;
  location?: string;
  profile_picture_url?: string;
}

export interface UserSkill {
  user_skill_id: string;
  skill_name: string;
  category_name: string;
  experience_years: number;
  proficiency: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  description?: string;
}

export interface Provider {
  user_id: string;
  full_name: string;
  bio?: string;
  location?: string;
  profile_picture_url?: string;
  average_rating: number;
  skill_count: number;
}

export interface Conversation {
  conversation_id: string;
  updated_at: string;
  other_user_id?: string;
  other_name?: string;
  last_message?: string;
  unread_count: number;
}

export interface Connection {
  connection_id: string;
  requester_id: string;
  provider_id: string;
  status: 'Pending' | 'Accepted' | 'Declined';
}

export interface ConversationDetails {
  conversation_id: string;
  other_user: { user_id: string; full_name: string } | null;
  connection: Connection | null;
  agreements: Agreement[];
}

export interface Message {
  message_id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  message_text: string;
  created_at: string;
  read_at?: string;
}

export interface Agreement {
  agreement_id: string;
  conversation_id: string;
  created_by: string;
  service_description: string;
  agreed_price: string;
  currency: string;
  duration_minutes: number;
  status: 'Proposed' | 'Confirmed' | 'Completed' | 'Cancelled';
  created_at: string;
  my_rating?: number | null;
}
