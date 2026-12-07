/** Types mirroring the FastAPI contracts in backend/api. */

export type BloodGroup = 'O-' | 'O+' | 'A-' | 'A+' | 'B-' | 'B+' | 'AB-' | 'AB+';
export type DonorStatus = 'available' | 'recently_donated' | 'unavailable';
export type NotificationMode = 'sandbox' | 'real';

export interface SystemStatus {
  status: string;
  llm_engine: string;
  llm_active: boolean;
  rag_status: string;
  memory_backend: string;
  notification_mode: NotificationMode;
  notification_count: number;
  /** 'simulated' in sandbox; 'not_connected' when real mode has no carrier hookup yet. */
  notification_delivery?: 'simulated' | 'not_connected' | 'delivered';
  supported_locations?: string[];
  donor_data?: 'test_data' | string;
}

export interface Bank {
  bank_id: string;
  bank_name: string;
  address: string;
  contact: string;
  distance_km: number | null;
  distance_method?: 'driving' | 'straight_line' | null;
  source?: 'data.gov.in' | 'built_in_directory';
  geo?: { lat: number; lng: number };
}

export interface BanksResponse {
  location: string;
  radius_km: number;
  supported?: boolean;
  source?: string | null;
  count: number;
  banks: Bank[];
}

export interface Donor {
  donor_id: string;
  blood_group: string;
  approx_location: string;
  availability_status: DonorStatus;
  last_status_update: string;
  reliability_rate?: number;
  response_count?: number;
  avg_response_time?: number;
}

export interface DonorsResponse {
  count: number;
  donors: Donor[];
}

export interface ReasoningStep {
  step: string;
  reasoning: string[];
  confidence?: number;
}

export interface GuidelineSource {
  rule_id: string;
  text: string;
  source: string;
  category?: string;
  relevance?: number;
}

export interface QueryResponse {
  recommendation: string;
  confidence: number;
  reasoning_trail: ReasoningStep[];
  parsed_request: {
    request_type: 'request_blood' | 'donor_eligibility' | string;
    blood_group: string;
    location: string;
    context: string;
  };
  eligible_donors: Donor[];
  eligible_banks: Bank[];
  sources?: GuidelineSource[];
  engine?: 'gemini' | 'rules';
}

export interface QueryRequest {
  query: string;
  location: string;
  blood_group?: string | null;
  user_type?: string;
}

export interface AuditEntry {
  timestamp: string;
  channel: string;
  phone_hash?: string;
  phone_display?: string;
  type?: string | null;
  recipient_type?: string;
  mode?: NotificationMode;
  message_preview: string;
  status: 'sent_sandbox' | 'attempted_real' | 'failed' | 'pending' | string;
  bank?: string;
  error?: string;
}

export interface AuditResponse {
  total: number;
  entries: AuditEntry[];
}

export interface NotifyRequest {
  recipient_type: 'donor' | 'patient' | 'bank';
  recipient_id: string;
  recipient_name: string;
  blood_group: string;
  location: string;
  bank_info?: { name: string; contact: string } | null;
}

export interface NotifyResponse {
  success: boolean;
  status: string;
  audit_entry: AuditEntry | null;
}
