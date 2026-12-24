import type { Doctor } from './appointment';
import type { DiseaseProfile } from './chronic-disease';
import type {
  DoseStatus,
  EmergencyContact,
  FrequencyType,
  MedicineForm,
  MedicineFrequency,
  NotificationSettings,
  NotificationType,
  OrderDelivery,
  OrderItem,
  OrderVendor,
  ParsedMedicine,
  PillColor,
  UserRole,
} from './index';
import type { AnalysisResult } from './prescription-analysis';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AppointmentStatus =
  | 'scheduled'
  | 'confirmed'
  | 'in-progress'
  | 'completed'
  | 'cancelled';

export type PrescriptionStatus = 'pending' | 'processed' | 'error';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          email: string;
          role: UserRole;
          elderly_mode: boolean;
          timezone: string;
          caregiver_invite_code: string | null;
          voice_reminders_enabled: boolean;
          notifications_enabled: boolean;
          notification_settings: NotificationSettings;
          age: number | null;
          phone: string | null;
          address: string | null;
          emergency_contact: EmergencyContact | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          email: string;
          role?: UserRole;
          elderly_mode?: boolean;
          timezone?: string;
          caregiver_invite_code?: string | null;
          voice_reminders_enabled?: boolean;
          notifications_enabled?: boolean;
          notification_settings?: NotificationSettings;
          age?: number | null;
          phone?: string | null;
          address?: string | null;
          emergency_contact?: EmergencyContact | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          email?: string;
          role?: UserRole;
          elderly_mode?: boolean;
          timezone?: string;
          caregiver_invite_code?: string | null;
          voice_reminders_enabled?: boolean;
          notifications_enabled?: boolean;
          notification_settings?: NotificationSettings;
          age?: number | null;
          phone?: string | null;
          address?: string | null;
          emergency_contact?: EmergencyContact | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      medicines: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          nickname: string | null;
          strength: string;
          form: MedicineForm;
          color_tag: PillColor | null;
          icon_key: string | null;
          stock_count: number;
          refill_threshold: number;
          instructions: string | null;
          frequency: MedicineFrequency | null;
          start_date: string | null;
          end_date: string | null;
          prescribed_by: string | null;
          refills_remaining: number | null;
          quantity: number | null;
          side_effects: string[] | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          nickname?: string | null;
          strength: string;
          form?: MedicineForm;
          color_tag?: PillColor | null;
          icon_key?: string | null;
          stock_count?: number;
          refill_threshold?: number;
          instructions?: string | null;
          frequency?: MedicineFrequency | null;
          start_date?: string | null;
          end_date?: string | null;
          prescribed_by?: string | null;
          refills_remaining?: number | null;
          quantity?: number | null;
          side_effects?: string[] | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          nickname?: string | null;
          strength?: string;
          form?: MedicineForm;
          color_tag?: PillColor | null;
          icon_key?: string | null;
          stock_count?: number;
          refill_threshold?: number;
          instructions?: string | null;
          frequency?: MedicineFrequency | null;
          start_date?: string | null;
          end_date?: string | null;
          prescribed_by?: string | null;
          refills_remaining?: number | null;
          quantity?: number | null;
          side_effects?: string[] | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      schedules: {
        Row: {
          id: string;
          medicine_id: string;
          frequency_type: FrequencyType;
          times_of_day: string[];
          days_of_week: number[] | null;
          interval_days: number | null;
          interval_hours: number | null;
          start_date: string;
          end_date: string | null;
          dosage_amount: number;
          dosage_unit: string;
          max_dose_per_day: number | null;
          max_dose_per_intake: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          medicine_id: string;
          frequency_type?: FrequencyType;
          times_of_day?: string[];
          days_of_week?: number[] | null;
          interval_days?: number | null;
          interval_hours?: number | null;
          start_date?: string;
          end_date?: string | null;
          dosage_amount?: number;
          dosage_unit?: string;
          max_dose_per_day?: number | null;
          max_dose_per_intake?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          frequency_type?: FrequencyType;
          times_of_day?: string[];
          days_of_week?: number[] | null;
          interval_days?: number | null;
          interval_hours?: number | null;
          start_date?: string;
          end_date?: string | null;
          dosage_amount?: number;
          dosage_unit?: string;
          max_dose_per_day?: number | null;
          max_dose_per_intake?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      dose_logs: {
        Row: {
          id: string;
          user_id: string;
          medicine_id: string;
          scheduled_time: string;
          taken_time: string | null;
          status: DoseStatus;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          medicine_id: string;
          scheduled_time: string;
          taken_time?: string | null;
          status?: DoseStatus;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          taken_time?: string | null;
          status?: DoseStatus;
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      disease_profiles: {
        Row: {
          id: string;
          user_id: string;
          disease_id: string;
          disease_name: string;
          personal_info: DiseaseProfile['personalInfo'];
          symptoms: string[];
          lifestyle: DiseaseProfile['lifestyle'];
          medication_history: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          disease_id: string;
          disease_name: string;
          personal_info?: DiseaseProfile['personalInfo'];
          symptoms?: string[];
          lifestyle?: DiseaseProfile['lifestyle'];
          medication_history?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          disease_id?: string;
          disease_name?: string;
          personal_info?: DiseaseProfile['personalInfo'];
          symptoms?: string[];
          lifestyle?: DiseaseProfile['lifestyle'];
          medication_history?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      prescriptions: {
        Row: {
          id: string;
          user_id: string;
          file_name: string;
          storage_path: string | null;
          file_mime_type: string | null;
          file_size_bytes: number | null;
          uploaded_at: string;
          parsed_medicines: ParsedMedicine[];
          status: PrescriptionStatus;
          analysis_result: AnalysisResult | null;
          linked_disease_profiles: string[];
          is_analyzed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          file_name: string;
          storage_path?: string | null;
          file_mime_type?: string | null;
          file_size_bytes?: number | null;
          uploaded_at?: string;
          parsed_medicines?: ParsedMedicine[];
          status?: PrescriptionStatus;
          analysis_result?: AnalysisResult | null;
          linked_disease_profiles?: string[];
          is_analyzed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          file_name?: string;
          storage_path?: string | null;
          file_mime_type?: string | null;
          file_size_bytes?: number | null;
          parsed_medicines?: ParsedMedicine[];
          status?: PrescriptionStatus;
          analysis_result?: AnalysisResult | null;
          linked_disease_profiles?: string[];
          is_analyzed?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: NotificationType;
          message: string;
          medicine_id: string | null;
          is_read: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: NotificationType;
          message: string;
          medicine_id?: string | null;
          is_read?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          is_read?: boolean;
          message?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      caregiver_links: {
        Row: {
          id: string;
          caregiver_id: string;
          patient_id: string;
          patient_name: string;
          caregiver_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          caregiver_id: string;
          patient_id: string;
          patient_name: string;
          caregiver_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          patient_name?: string;
          caregiver_name?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          user_id: string;
          vendor: OrderVendor;
          items: OrderItem[];
          notes: string | null;
          delivery: OrderDelivery;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          vendor: OrderVendor;
          items: OrderItem[];
          notes?: string | null;
          delivery: OrderDelivery;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          vendor?: OrderVendor;
          items?: OrderItem[];
          notes?: string | null;
          delivery?: OrderDelivery;
          updated_at?: string;
        };
        Relationships: [];
      };
      appointments: {
        Row: {
          id: string;
          patient_id: string;
          doctor_id: string;
          doctor: Doctor;
          scheduled_date: string;
          scheduled_time: string;
          duration: number;
          reason: string;
          symptoms: string | null;
          status: AppointmentStatus;
          meeting_url: string | null;
          notes: string | null;
          is_instant: boolean;
          link_sent_to_doctor: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          patient_id: string;
          doctor_id: string;
          doctor: Doctor;
          scheduled_date: string;
          scheduled_time: string;
          duration?: number;
          reason: string;
          symptoms?: string | null;
          status?: AppointmentStatus;
          meeting_url?: string | null;
          notes?: string | null;
          is_instant?: boolean;
          link_sent_to_doctor?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          scheduled_date?: string;
          scheduled_time?: string;
          duration?: number;
          reason?: string;
          symptoms?: string | null;
          status?: AppointmentStatus;
          meeting_url?: string | null;
          notes?: string | null;
          link_sent_to_doctor?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_caregiver_of: {
        Args: { p_patient_id: string };
        Returns: boolean;
      };
      link_caregiver_by_invite_code: {
        Args: { p_invite_code: string };
        Returns: Database['public']['Tables']['caregiver_links']['Row'];
      };
    };
    Enums: {
      user_role: UserRole;
      medicine_form: MedicineForm;
      pill_color: PillColor;
      frequency_type: FrequencyType;
      dose_status: DoseStatus;
      prescription_status: PrescriptionStatus;
      notification_type: NotificationType;
      appointment_status: AppointmentStatus;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
