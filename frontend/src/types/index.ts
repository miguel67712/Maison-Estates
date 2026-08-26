export type Role = 'customer' | 'agent' | 'owner' | 'admin'
export type ListingKind = 'rent' | 'sale'
export type PropertyType = 'house' | 'apartment' | 'condo' | 'villa' | 'studio' | 'commercial' | 'land'
export type PropertyStatus = 'pending' | 'approved' | 'rejected' | 'sold' | 'rented'
export type InquiryType = 'general' | 'viewing' | 'rental' | 'purchase'
export type InquiryStatus = 'new' | 'in_progress' | 'approved' | 'rejected' | 'closed'
export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded'

export interface User {
  id: string; full_name: string; email: string
  phone?: string; avatar_url?: string; bio?: string
  role: Role; created_at: string
  is_active: boolean
}

export interface PropertyImage { id: string; image_url: string; display_order: number }

export interface Property {
  id: string; owner_id: string; title: string; description: string
  price: number; listing_kind: ListingKind; property_type: PropertyType
  status: PropertyStatus; bedrooms: number; bathrooms: number
  area_sqft?: number; city: string; address: string
  latitude?: number; longitude?: number
  contact_name?: string; contact_email?: string; contact_phone?: string
  views: number; featured: boolean; cover_image?: string
  images?: PropertyImage[]
  owner_name?: string; owner_email?: string; owner_phone?: string; owner_avatar?: string
  created_at: string; updated_at: string
}

export interface Inquiry {
  id: string; property_id: string; property_title?: string; property_city?: string
  sender_id?: string; recipient_id: string
  sender_name: string; sender_email: string; sender_phone?: string
  message: string; inquiry_type: InquiryType; status: InquiryStatus; created_at: string
}

export interface BookingRequest {
  id: string; property_id: string; property_title?: string; city?: string
  requester_id: string; requester_name?: string; requester_email?: string; requester_phone?: string
  request_type: 'viewing' | 'rental' | 'purchase'
  status: BookingStatus; preferred_date?: string; message?: string; agent_notes?: string
  created_at: string
}

export interface Transaction {
  id: string; user_id: string; property_id: string; property_title?: string
  amount: number; currency: string; payment_status: PaymentStatus
  payment_method?: string; reference?: string; notes?: string; created_at: string
}

export interface Paginated<T> { data: T[]; total: number; page: number; limit: number; pages: number }

export interface AdminStats {
  properties: { total: number; pending: number; approved: number; rejected: number; sold: number; rented: number }
  users: { total: number; admins: number; agents: number; owners: number; customers: number; inactive: number }
  inquiries: { total: number; new_count: number }
  bookings: { total: number; pending: number }
  transactions: { total: number; completed: number; revenue: number }
}
