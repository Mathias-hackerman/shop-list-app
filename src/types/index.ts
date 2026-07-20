export interface Profile {
  id: string;
  display_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShoppingList {
  id: string;
  owner_id: string;
  name: string;
  created_at: string;
  updated_at: string;
  owner_display_name?: string | null; // helper to store owner's name
}

export interface ShoppingItem {
  id: string;
  list_id: string;
  name: string;
  position: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListShare {
  list_id: string;
  user_id: string;
  profile?: Profile; // join helper
}
