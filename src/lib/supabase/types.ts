/* eslint-disable @typescript-eslint/no-explicit-any */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      cities: {
        Row: {
          id: string
          name: string
          state: string
          is_active: boolean
          created_at: string
          district_id: string | null
        }
        Insert: {
          id?: string
          name: string
          state: string
          is_active?: boolean
          created_at?: string
          district_id?: string | null
        }
        Update: {
          id?: string
          name?: string
          state?: string
          is_active?: boolean
          created_at?: string
          district_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cities_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "DISTRICTS"
            referencedColumns: ["ID"]
          },
        ]
      }
      patients: {
        Row: {
          id: string
          phone: string
          name: string | null
          dob: string | null
          gender: string | null
          created_at: string
          updated_at: string
          blood_type: string
          notification_preferences: Json
          city_id: string | null
          deleted_at: string | null
          clinic_id: string | null
          email: string | null
        }
        Insert: {
          id?: string
          phone: string
          name?: string | null
          dob?: string | null
          gender?: string | null
          created_at?: string
          updated_at?: string
          blood_type?: string
          notification_preferences?: Json
          city_id?: string | null
          deleted_at?: string | null
          clinic_id?: string | null
          email?: string | null
        }
        Update: {
          id?: string
          phone?: string
          name?: string | null
          dob?: string | null
          gender?: string | null
          created_at?: string
          updated_at?: string
          blood_type?: string
          notification_preferences?: Json
          city_id?: string | null
          deleted_at?: string | null
          clinic_id?: string | null
          email?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patients_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "CITIES"
            referencedColumns: ["ID"]
          },
          {
            foreignKeyName: "patients_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "CLINICS"
            referencedColumns: ["ID"]
          },
        ]
      }
      hospitals: {
        Row: {
          id: string
          name: string
          address: string
          specialties: string
          rating: number | null
          images: string
          is_active: boolean
          created_at: string
          updated_at: string
          accepts_aarogyasri: boolean
          is_marketplace_active: boolean
          facility_type: string
          equipment_available: string | null
          description: string | null
          map_url: string | null
          search_vector: any | null
        }
        Insert: {
          id?: string
          name: string
          address: string
          specialties?: string
          rating?: number | null
          images?: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
          accepts_aarogyasri?: boolean
          is_marketplace_active?: boolean
          facility_type?: string
          equipment_available?: string | null
          description?: string | null
          map_url?: string | null
          search_vector?: any | null
        }
        Update: {
          id?: string
          name?: string
          address?: string
          specialties?: string
          rating?: number | null
          images?: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
          accepts_aarogyasri?: boolean
          is_marketplace_active?: boolean
          facility_type?: string
          equipment_available?: string | null
          description?: string | null
          map_url?: string | null
          search_vector?: any | null
        }
        Relationships: [
        ]
      }
      doctors: {
        Row: {
          id: string
          name: string
          specialty: string
          experience_years: number
          rating: number | null
          consultation_fee: number
          bio: string | null
          image: string | null
          is_active: boolean
          created_at: string
          updated_at: string
          search_vector: any | null
          phone: string | null
          role: string | null
          clinic_id: string | null
          is_verified: boolean
          marketplace_visible: boolean
          is_pro_active: boolean | null
        }
        Insert: {
          id?: string
          name: string
          specialty: string
          experience_years?: number
          rating?: number | null
          consultation_fee?: number
          bio?: string | null
          image?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
          search_vector?: any | null
          phone?: string | null
          role?: string | null
          clinic_id?: string | null
          is_verified?: boolean
          marketplace_visible?: boolean
          is_pro_active?: boolean | null
        }
        Update: {
          id?: string
          name?: string
          specialty?: string
          experience_years?: number
          rating?: number | null
          consultation_fee?: number
          bio?: string | null
          image?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
          search_vector?: any | null
          phone?: string | null
          role?: string | null
          clinic_id?: string | null
          is_verified?: boolean
          marketplace_visible?: boolean
          is_pro_active?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "doctors_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "CLINICS"
            referencedColumns: ["ID"]
          },
        ]
      }
      slots: {
        Row: {
          id: string
          entity_type: string
          entity_id: string
          date: string
          is_locked: boolean
          locked_by_patient_id: string | null
          lock_expires_at: string | null
          is_booked: boolean
          created_at: string
          hospital_id: string | null
        }
        Insert: {
          id?: string
          entity_type: string
          entity_id: string
          date: string
          is_locked?: boolean
          locked_by_patient_id?: string | null
          lock_expires_at?: string | null
          is_booked?: boolean
          created_at?: string
          hospital_id?: string | null
        }
        Update: {
          id?: string
          entity_type?: string
          entity_id?: string
          date?: string
          is_locked?: boolean
          locked_by_patient_id?: string | null
          lock_expires_at?: string | null
          is_booked?: boolean
          created_at?: string
          hospital_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "slots_locked_by_patient_id_fkey"
            columns: ["locked_by_patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "slots_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "HOSPITALS"
            referencedColumns: ["ID"]
          },
        ]
      }
      coupons: {
        Row: {
          id: string
          code: string
          discount_type: string
          discount_value: number
          max_uses: number | null
          used_count: number
          service_type: string | null
          hospital_id: string | null
          city_id: string | null
          valid_until: string | null
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          code: string
          discount_type: string
          discount_value: number
          max_uses?: number | null
          used_count?: number
          service_type?: string | null
          hospital_id?: string | null
          city_id?: string | null
          valid_until?: string | null
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          code?: string
          discount_type?: string
          discount_value?: number
          max_uses?: number | null
          used_count?: number
          service_type?: string | null
          hospital_id?: string | null
          city_id?: string | null
          valid_until?: string | null
          is_active?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupons_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupons_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          id: string
          type: string
          doctor_id: string | null
          chief_complaint: string | null
          status: string
          amount: number
          coupon_id: string | null
          payment_ref: string | null
          created_at: string
          updated_at: string
          reminder_24h_sent: boolean
          reminder_2h_sent: boolean
          clinical_notes: string | null
          diagnostic_center_id: string | null
          is_home_collection: boolean | null
          diagnostic_service_id: string | null
          cancellation_reason: string | null
          tenant_id: string | null
          admin_note: string | null
          queue_status: any | null
          token_number: number | null
          consultation_fee: number | null
          follow_up_date: string | null
          appointment_time: string | null
        }
        Insert: {
          id?: string
          type: string
          doctor_id?: string | null
          chief_complaint?: string | null
          status?: string
          amount?: number
          coupon_id?: string | null
          payment_ref?: string | null
          created_at?: string
          updated_at?: string
          reminder_24h_sent?: boolean
          reminder_2h_sent?: boolean
          clinical_notes?: string | null
          diagnostic_center_id?: string | null
          is_home_collection?: boolean | null
          diagnostic_service_id?: string | null
          cancellation_reason?: string | null
          tenant_id?: string | null
          admin_note?: string | null
          queue_status?: any | null
          token_number?: number | null
          consultation_fee?: number | null
          follow_up_date?: string | null
          appointment_time?: string | null
        }
        Update: {
          id?: string
          type?: string
          doctor_id?: string | null
          chief_complaint?: string | null
          status?: string
          amount?: number
          coupon_id?: string | null
          payment_ref?: string | null
          created_at?: string
          updated_at?: string
          reminder_24h_sent?: boolean
          reminder_2h_sent?: boolean
          clinical_notes?: string | null
          diagnostic_center_id?: string | null
          is_home_collection?: boolean | null
          diagnostic_service_id?: string | null
          cancellation_reason?: string | null
          tenant_id?: string | null
          admin_note?: string | null
          queue_status?: any | null
          token_number?: number | null
          consultation_fee?: number | null
          follow_up_date?: string | null
          appointment_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_diagnostic_center_id_fkey"
            columns: ["diagnostic_center_id"]
            isOneToOne: false
            referencedRelation: "DIAGNOSTIC_CENTERS"
            referencedColumns: ["ID"]
          },
          {
            foreignKeyName: "bookings_diagnostic_service_id_fkey"
            columns: ["diagnostic_service_id"]
            isOneToOne: false
            referencedRelation: "DIAGNOSTIC_SERVICES"
            referencedColumns: ["ID"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "TENANTS"
            referencedColumns: ["ID"]
          },
        ]
      }
      reviews: {
        Row: {
          id: string
          doctor_id: string | null
          doctor_rating: number | null
          hospital_rating: number
          comment: string | null
          created_at: string
        }
        Insert: {
          id?: string
          doctor_id?: string | null
          doctor_rating?: number | null
          hospital_rating: number
          comment?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          doctor_id?: string | null
          doctor_rating?: number | null
          hospital_rating?: number
          comment?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_reports: {
        Row: {
          id: string
          booking_id: string | null
          file_path: string
          file_name: string
          uploaded_at: string
          doctor_id: string | null
          report_type: string | null
          deleted_at: string | null
          hospital_id: string | null
          uploaded_by_clinic_id: string | null
          report_data: Json | null
        }
        Insert: {
          id?: string
          booking_id?: string | null
          file_path: string
          file_name: string
          uploaded_at?: string
          doctor_id?: string | null
          report_type?: string | null
          deleted_at?: string | null
          hospital_id?: string | null
          uploaded_by_clinic_id?: string | null
          report_data?: Json | null
        }
        Update: {
          id?: string
          booking_id?: string | null
          file_path?: string
          file_name?: string
          uploaded_at?: string
          doctor_id?: string | null
          report_type?: string | null
          deleted_at?: string | null
          hospital_id?: string | null
          uploaded_by_clinic_id?: string | null
          report_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "medical_reports_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_reports_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "DOCTORS"
            referencedColumns: ["ID"]
          },
          {
            foreignKeyName: "medical_reports_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "HOSPITALS"
            referencedColumns: ["ID"]
          },
          {
            foreignKeyName: "medical_reports_uploaded_by_clinic_id_fkey"
            columns: ["uploaded_by_clinic_id"]
            isOneToOne: false
            referencedRelation: "CLINICS"
            referencedColumns: ["ID"]
          },
        ]
      }
      prescriptions: {
        Row: {
          id: string
          file_path: string
          uploaded_at: string
          booking_id: string | null
          hospital_id: string | null
          diagnosis: string | null
          vitals: Json | null
          medications: Json
          notes: string | null
          is_delivered: boolean | null
          created_at: string
          deleted_at: string | null
        }
        Insert: {
          id?: string
          file_path: string
          uploaded_at?: string
          booking_id?: string | null
          hospital_id?: string | null
          diagnosis?: string | null
          vitals?: Json | null
          medications?: Json
          notes?: string | null
          is_delivered?: boolean | null
          created_at?: string
          deleted_at?: string | null
        }
        Update: {
          id?: string
          file_path?: string
          uploaded_at?: string
          booking_id?: string | null
          hospital_id?: string | null
          diagnosis?: string | null
          vitals?: Json | null
          medications?: Json
          notes?: string | null
          is_delivered?: boolean | null
          created_at?: string
          deleted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          id: string | null
          category: string
          subject: string
          status: string | null
          created_at: string | null
          updated_at: string | null
          patient_id: string | null
          description: string
        }
        Insert: {
          id?: string | null
          category: string
          subject: string
          status?: string | null
          created_at?: string | null
          updated_at?: string | null
          patient_id?: string | null
          description: string
        }
        Update: {
          id?: string | null
          category?: string
          subject?: string
          status?: string | null
          created_at?: string | null
          updated_at?: string | null
          patient_id?: string | null
          description?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_messages: {
        Row: {
          id: string
          sender_type: string
          message: string
          created_at: string
        }
        Insert: {
          id?: string
          sender_type: string
          message: string
          created_at?: string
        }
        Update: {
          id?: string
          sender_type?: string
          message?: string
          created_at?: string
        }
        Relationships: [
        ]
      }
      whatsapp_sessions: {
        Row: {
          id: string
          phone: string
          state: string
          data: Json
          updated_at: string
        }
        Insert: {
          id?: string
          phone: string
          state?: string
          data?: Json
          updated_at?: string
        }
        Update: {
          id?: string
          phone?: string
          state?: string
          data?: Json
          updated_at?: string
        }
        Relationships: [
        ]
      }
      clinics: {
        Row: {
          id: string
          name: string
          address: string
          is_active: boolean
          created_at: string
          updated_at: string
          is_marketplace_active: boolean
          phone: string | null
          twilio_whatsapp_number: string | null
        }
        Insert: {
          id?: string
          name: string
          address: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
          is_marketplace_active?: boolean
          phone?: string | null
          twilio_whatsapp_number?: string | null
        }
        Update: {
          id?: string
          name?: string
          address?: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
          is_marketplace_active?: boolean
          phone?: string | null
          twilio_whatsapp_number?: string | null
        }
        Relationships: [
        ]
      }
      platform_settings: {
        Row: {
          id: string | null
          setting_key: string
          setting_value: string
          description: string | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          id?: string | null
          setting_key: string
          setting_value: string
          description?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          id?: string | null
          setting_key?: string
          setting_value?: string
          description?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
        ]
      }
      audit_logs: {
        Row: {
          id: string | null
          user_id: string | null
          user_role: string
          action_type: string
          entity_type: string
          entity_id: string | null
          previous_state: Json | null
          new_state: Json | null
          ip_address: string | null
          created_at: string | null
          actor_id: string | null
          action: string | null
          target_type: string | null
          target_id: string | null
          old_value: Json | null
          new_value: Json | null
          target_table: string | null
          metadata: Json | null
        }
        Insert: {
          id?: string | null
          user_id?: string | null
          user_role?: string
          action_type: string
          entity_type: string
          entity_id?: string | null
          previous_state?: Json | null
          new_state?: Json | null
          ip_address?: string | null
          created_at?: string | null
          actor_id?: string | null
          action?: string | null
          target_type?: string | null
          target_id?: string | null
          old_value?: Json | null
          new_value?: Json | null
          target_table?: string | null
          metadata?: Json | null
        }
        Update: {
          id?: string | null
          user_id?: string | null
          user_role?: string
          action_type?: string
          entity_type?: string
          entity_id?: string | null
          previous_state?: Json | null
          new_state?: Json | null
          ip_address?: string | null
          created_at?: string | null
          actor_id?: string | null
          action?: string | null
          target_type?: string | null
          target_id?: string | null
          old_value?: Json | null
          new_value?: Json | null
          target_table?: string | null
          metadata?: Json | null
        }
        Relationships: [
        ]
      }
      hospital_doctors: {
        Row: {
          id: string
          mapped_at: string
          is_active: boolean
        }
        Insert: {
          id?: string
          mapped_at?: string
          is_active?: boolean
        }
        Update: {
          id?: string
          mapped_at?: string
          is_active?: boolean
        }
        Relationships: [
        ]
      }
      departments: {
        Row: {
          id: string
          name: string
          description: string | null
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          is_active?: boolean
          created_at?: string
        }
        Relationships: [
        ]
      }
      hospital_services: {
        Row: {
          id: string
          department_id: string | null
          service_type: any
          name: string
          description: string | null
          price: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          department_id?: string | null
          service_type?: any
          name: string
          description?: string | null
          price?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          department_id?: string | null
          service_type?: any
          name?: string
          description?: string | null
          price?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_services_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_subscriptions: {
        Row: {
          id: string
          plan_tier: string
          status: string
          auto_renew: boolean
          current_period_start: string
          current_period_end: string
          created_at: string
        }
        Insert: {
          id?: string
          plan_tier?: string
          status?: string
          auto_renew?: boolean
          current_period_start?: string
          current_period_end?: string
          created_at?: string
        }
        Update: {
          id?: string
          plan_tier?: string
          status?: string
          auto_renew?: boolean
          current_period_start?: string
          current_period_end?: string
          created_at?: string
        }
        Relationships: [
        ]
      }
      hospital_billing_history: {
        Row: {
          id: string
          amount: number
          currency: string
          description: string
          invoice_url: string | null
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          amount: number
          currency?: string
          description: string
          invoice_url?: string | null
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          amount?: number
          currency?: string
          description?: string
          invoice_url?: string | null
          status?: string
          created_at?: string
        }
        Relationships: [
        ]
      }
      clinic_staff: {
        Row: {
          id: string
          phone: string
          role: string
          is_active: boolean
          created_at: string
          hospital_id: string | null
        }
        Insert: {
          id?: string
          phone: string
          role?: string
          is_active?: boolean
          created_at?: string
          hospital_id?: string | null
        }
        Update: {
          id?: string
          phone?: string
          role?: string
          is_active?: boolean
          created_at?: string
          hospital_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clinic_staff_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "HOSPITALS"
            referencedColumns: ["ID"]
          },
        ]
      }
      clinic_doctors: {
        Row: {
          id: string
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          is_active?: boolean
          created_at?: string
        }
        Relationships: [
        ]
      }
      clinic_queues: {
        Row: {
          id: string
          doctor_id: string | null
          patient_name: string
          patient_phone: string
          token_number: number
          status: string
          whatsapp_sent: boolean
          created_at: string
          updated_at: string
          token_prefix: string | null
          age: number | null
          payment_mode: string | null
        }
        Insert: {
          id?: string
          doctor_id?: string | null
          patient_name: string
          patient_phone: string
          token_number: number
          status?: string
          whatsapp_sent?: boolean
          created_at?: string
          updated_at?: string
          token_prefix?: string | null
          age?: number | null
          payment_mode?: string | null
        }
        Update: {
          id?: string
          doctor_id?: string | null
          patient_name?: string
          patient_phone?: string
          token_number?: number
          status?: string
          whatsapp_sent?: boolean
          created_at?: string
          updated_at?: string
          token_prefix?: string | null
          age?: number | null
          payment_mode?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clinic_queues_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_subscriptions: {
        Row: {
          id: string
          plan_tier: string
          status: string
          auto_renew: boolean
          expires_at: string
          created_at: string
          doctor_id: string | null
        }
        Insert: {
          id?: string
          plan_tier?: string
          status?: string
          auto_renew?: boolean
          expires_at?: string
          created_at?: string
          doctor_id?: string | null
        }
        Update: {
          id?: string
          plan_tier?: string
          status?: string
          auto_renew?: boolean
          expires_at?: string
          created_at?: string
          doctor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clinic_subscriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "DOCTORS"
            referencedColumns: ["ID"]
          },
        ]
      }
      clinic_wallets: {
        Row: {
          id: string
          balance: number
          updated_at: string
        }
        Insert: {
          id?: string
          balance?: number
          updated_at?: string
        }
        Update: {
          id?: string
          balance?: number
          updated_at?: string
        }
        Relationships: [
        ]
      }
      clinic_wallet_transactions: {
        Row: {
          id: string
          amount: number
          type: string
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          amount: number
          type: string
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          amount?: number
          type?: string
          description?: string | null
          created_at?: string
        }
        Relationships: [
        ]
      }
      revenue_logs: {
        Row: {
          id: string
          entity_id: string
          entity_type: string
          gross_amount: number
          commission_amount: number
          net_amount: number
          commission_rate: number
          status: string
          created_at: string
          hospital_id: string | null
          booking_id: string | null
          transaction_ref: string | null
          clinic_id: string | null
        }
        Insert: {
          id?: string
          entity_id: string
          entity_type: string
          gross_amount?: number
          commission_amount?: number
          net_amount?: number
          commission_rate: number
          status?: string
          created_at?: string
          hospital_id?: string | null
          booking_id?: string | null
          transaction_ref?: string | null
          clinic_id?: string | null
        }
        Update: {
          id?: string
          entity_id?: string
          entity_type?: string
          gross_amount?: number
          commission_amount?: number
          net_amount?: number
          commission_rate?: number
          status?: string
          created_at?: string
          hospital_id?: string | null
          booking_id?: string | null
          transaction_ref?: string | null
          clinic_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "revenue_logs_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revenue_logs_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revenue_logs_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "CLINICS"
            referencedColumns: ["ID"]
          },
          {
            foreignKeyName: "revenue_logs_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "HOSPITALS"
            referencedColumns: ["ID"]
          },
        ]
      }
      wallet_usage_logs: {
        Row: {
          id: string
          type: string
          meta_cost: number
          charged_amount: number
          margin: number
          conversation_id: string | null
          metadata: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          type?: string
          meta_cost: number
          charged_amount: number
          margin: number
          conversation_id?: string | null
          metadata?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          type?: string
          meta_cost?: number
          charged_amount?: number
          margin?: number
          conversation_id?: string | null
          metadata?: Json | null
          created_at?: string
        }
        Relationships: [
        ]
      }
      wallets: {
        Row: {
          id: string
          entity_id: string | null
          entity_type: string | null
          balance: number
          updated_at: string
        }
        Insert: {
          id?: string
          entity_id?: string | null
          entity_type?: string | null
          balance?: number
          updated_at?: string
        }
        Update: {
          id?: string
          entity_id?: string | null
          entity_type?: string | null
          balance?: number
          updated_at?: string
        }
        Relationships: [
        ]
      }
      wallet_transactions: {
        Row: {
          id: string
          amount: number
          type: string
          reason: string
          meta_cost: number | null
          margin: number | null
          metadata: Json | null
          created_at: string
          clinic_id: string | null
          doctor_id: string | null
          description: string | null
          patient_name: string | null
          message_type: string | null
        }
        Insert: {
          id?: string
          amount: number
          type: string
          reason: string
          meta_cost?: number | null
          margin?: number | null
          metadata?: Json | null
          created_at?: string
          clinic_id?: string | null
          doctor_id?: string | null
          description?: string | null
          patient_name?: string | null
          message_type?: string | null
        }
        Update: {
          id?: string
          amount?: number
          type?: string
          reason?: string
          meta_cost?: number | null
          margin?: number | null
          metadata?: Json | null
          created_at?: string
          clinic_id?: string | null
          doctor_id?: string | null
          description?: string | null
          patient_name?: string | null
          message_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "CLINICS"
            referencedColumns: ["ID"]
          },
          {
            foreignKeyName: "wallet_transactions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "DOCTORS"
            referencedColumns: ["ID"]
          },
        ]
      }
      payout_logs: {
        Row: {
          id: string
          entity_id: string
          entity_type: string
          amount: number
          period_month: number
          period_year: number
          status: string
          payment_ref: string | null
          processed_by: string | null
          processed_at: string | null
          created_at: string
          period_start: string | null
          period_end: string | null
        }
        Insert: {
          id?: string
          entity_id: string
          entity_type: string
          amount: number
          period_month: number
          period_year: number
          status?: string
          payment_ref?: string | null
          processed_by?: string | null
          processed_at?: string | null
          created_at?: string
          period_start?: string | null
          period_end?: string | null
        }
        Update: {
          id?: string
          entity_id?: string
          entity_type?: string
          amount?: number
          period_month?: number
          period_year?: number
          status?: string
          payment_ref?: string | null
          processed_by?: string | null
          processed_at?: string | null
          created_at?: string
          period_start?: string | null
          period_end?: string | null
        }
        Relationships: [
        ]
      }
      diagnostic_centers: {
        Row: {
          id: string
          name: string
          address: string
          location_lat: number | null
          location_lng: number | null
          images: string
          rating: number | null
          is_active: boolean
          is_marketplace_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          address: string
          location_lat?: number | null
          location_lng?: number | null
          images?: string
          rating?: number | null
          is_active?: boolean
          is_marketplace_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          address?: string
          location_lat?: number | null
          location_lng?: number | null
          images?: string
          rating?: number | null
          is_active?: boolean
          is_marketplace_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
        ]
      }
      diagnostic_services: {
        Row: {
          id: string
          name: string
          category: string
          price: number
          preparation_instructions: string | null
          sample_type: string | null
          turnaround_time_hours: number | null
          home_collection_available: boolean | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          category: string
          price?: number
          preparation_instructions?: string | null
          sample_type?: string | null
          turnaround_time_hours?: number | null
          home_collection_available?: boolean | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          category?: string
          price?: number
          preparation_instructions?: string | null
          sample_type?: string | null
          turnaround_time_hours?: number | null
          home_collection_available?: boolean | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
        ]
      }
      diagnostic_subscriptions: {
        Row: {
          id: string
          plan_tier: string
          status: string
          expires_at: string
          auto_renew: boolean
          created_at: string
        }
        Insert: {
          id?: string
          plan_tier?: string
          status?: string
          expires_at?: string
          auto_renew?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          plan_tier?: string
          status?: string
          expires_at?: string
          auto_renew?: boolean
          created_at?: string
        }
        Relationships: [
        ]
      }
      states: {
        Row: {
          id: string | null
          name: string
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string | null
          name: string
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string | null
          name?: string
          is_active?: boolean
          created_at?: string
        }
        Relationships: [
        ]
      }
      districts: {
        Row: {
          id: string | null
          name: string
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string | null
          name: string
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string | null
          name?: string
          is_active?: boolean
          created_at?: string
        }
        Relationships: [
        ]
      }
      otp_logs: {
        Row: {
          id: string | null
          phone: string
          requested_at: string | null
          ip_address: string | null
          success: boolean | null
          expires_at: string | null
          verify_attempts: number | null
          code: string | null
        }
        Insert: {
          id?: string | null
          phone: string
          requested_at?: string | null
          ip_address?: string | null
          success?: boolean | null
          expires_at?: string | null
          verify_attempts?: number | null
          code?: string | null
        }
        Update: {
          id?: string | null
          phone?: string
          requested_at?: string | null
          ip_address?: string | null
          success?: boolean | null
          expires_at?: string | null
          verify_attempts?: number | null
          code?: string | null
        }
        Relationships: [
        ]
      }
      otp_audit_logs: {
        Row: {
          id: string | null
          phone: string | null
          action: string | null
          ip_address: string | null
          status: string | null
          created_at: string | null
        }
        Insert: {
          id?: string | null
          phone?: string | null
          action?: string | null
          ip_address?: string | null
          status?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string | null
          phone?: string | null
          action?: string | null
          ip_address?: string | null
          status?: string | null
          created_at?: string | null
        }
        Relationships: [
        ]
      }
      auth_audit_logs: {
        Row: {
          id: string | null
          user_id: string
          role: string
          tenant_id: string | null
          ip_address: string | null
          event: string
          user_agent: string | null
          created_at: string | null
        }
        Insert: {
          id?: string | null
          user_id: string
          role: string
          tenant_id?: string | null
          ip_address?: string | null
          event: string
          user_agent?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string | null
          user_id?: string
          role?: string
          tenant_id?: string | null
          ip_address?: string | null
          event?: string
          user_agent?: string | null
          created_at?: string | null
        }
        Relationships: [
        ]
      }
      admin_accounts: {
        Row: {
          id: string | null
          email: string
          role: string
          hospital_id: string | null
          is_active: boolean | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string | null
          email: string
          role: string
          hospital_id?: string | null
          is_active?: boolean | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string | null
          email?: string
          role?: string
          hospital_id?: string | null
          is_active?: boolean | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_accounts_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_access_audit: {
        Row: {
          id: string | null
          accessor_id: string
          accessor_role: string
          entity_type: string
          entity_id: string
          patient_id: string
          action: string
          ip_address: string | null
          user_agent: string | null
          created_at: string | null
        }
        Insert: {
          id?: string | null
          accessor_id: string
          accessor_role: string
          entity_type: string
          entity_id: string
          patient_id: string
          action?: string
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string | null
          accessor_id?: string
          accessor_role?: string
          entity_type?: string
          entity_id?: string
          patient_id?: string
          action?: string
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string | null
        }
        Relationships: [
        ]
      }
      security_alerts: {
        Row: {
          id: string | null
          severity: string
          alert_type: string
          description: string | null
          metadata: Json | null
          is_resolved: boolean | null
          created_at: string | null
        }
        Insert: {
          id?: string | null
          severity: string
          alert_type: string
          description?: string | null
          metadata?: Json | null
          is_resolved?: boolean | null
          created_at?: string | null
        }
        Update: {
          id?: string | null
          severity?: string
          alert_type?: string
          description?: string | null
          metadata?: Json | null
          is_resolved?: boolean | null
          created_at?: string | null
        }
        Relationships: [
        ]
      }
      profiles: {
        Row: {
          id: string | null
          phone: string
          full_name: string | null
          avatar_url: string | null
          role: string
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string | null
          phone: string
          full_name?: string | null
          avatar_url?: string | null
          role?: string
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string | null
          phone?: string
          full_name?: string | null
          avatar_url?: string | null
          role?: string
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
        ]
      }
      tenants: {
        Row: {
          id: string | null
          name: string
          type: string
          city: string | null
          is_active: boolean | null
          metadata: Json | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string | null
          name: string
          type: string
          city?: string | null
          is_active?: boolean | null
          metadata?: Json | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string | null
          name?: string
          type?: string
          city?: string | null
          is_active?: boolean | null
          metadata?: Json | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
        ]
      }
      memberships: {
        Row: {
          id: string | null
          role: string
          is_primary: boolean | null
          created_at: string | null
        }
        Insert: {
          id?: string | null
          role: string
          is_primary?: boolean | null
          created_at?: string | null
        }
        Update: {
          id?: string | null
          role?: string
          is_primary?: boolean | null
          created_at?: string | null
        }
        Relationships: [
        ]
      }
      doctor_slot_templates: {
        Row: {
          id: string
          day_of_week: number
          start_time: string
          end_time: string
          duration_minutes: number
          max_patients: number
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          day_of_week: number
          start_time: string
          end_time: string
          duration_minutes?: number
          max_patients?: number
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          day_of_week?: number
          start_time?: string
          end_time?: string
          duration_minutes?: number
          max_patients?: number
          is_active?: boolean
          created_at?: string
        }
        Relationships: [
        ]
      }
      subscription_plans: {
        Row: {
          id: string | null
          name: string
          price: number
          duration_days: number
          features: string | null
          is_active: boolean | null
          created_at: string | null
        }
        Insert: {
          id?: string | null
          name: string
          price: number
          duration_days: number
          features?: string | null
          is_active?: boolean | null
          created_at?: string | null
        }
        Update: {
          id?: string | null
          name?: string
          price?: number
          duration_days?: number
          features?: string | null
          is_active?: boolean | null
          created_at?: string | null
        }
        Relationships: [
        ]
      }
      subscriptions: {
        Row: {
          id: string | null
          entity_id: string
          entity_type: string | null
          plan_id: string | null
          status: string | null
          starts_at: string | null
          expires_at: string | null
          cancelled_at: string | null
          created_at: string | null
        }
        Insert: {
          id?: string | null
          entity_id: string
          entity_type?: string | null
          plan_id?: string | null
          status?: string | null
          starts_at?: string | null
          expires_at?: string | null
          cancelled_at?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string | null
          entity_id?: string
          entity_type?: string | null
          plan_id?: string | null
          status?: string | null
          starts_at?: string | null
          expires_at?: string | null
          cancelled_at?: string | null
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "SUBSCRIPTION_PLANS"
            referencedColumns: ["ID"]
          },
        ]
      }
      referrals: {
        Row: {
          id: string
          service_requested: string | null
          status: string
          commission_settled: boolean | null
          created_at: string
        }
        Insert: {
          id?: string
          service_requested?: string | null
          status?: string
          commission_settled?: boolean | null
          created_at?: string
        }
        Update: {
          id?: string
          service_requested?: string | null
          status?: string
          commission_settled?: boolean | null
          created_at?: string
        }
        Relationships: [
        ]
      }
      payout_accounts: {
        Row: {
          id: string
          entity_id: string
          entity_type: string
          bank_name: string
          account_number_encrypted: string
          ifsc_code: string
          is_verified: boolean | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          entity_id: string
          entity_type: string
          bank_name: string
          account_number_encrypted: string
          ifsc_code: string
          is_verified?: boolean | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          entity_id?: string
          entity_type?: string
          bank_name?: string
          account_number_encrypted?: string
          ifsc_code?: string
          is_verified?: boolean | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
        ]
      }
      payout_requests: {
        Row: {
          id: string
          amount: number
          status: string
          processed_at: string | null
          transaction_ref: string | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          bank_details: Json
          wallet_id: string | null
        }
        Insert: {
          id?: string
          amount: number
          status?: string
          processed_at?: string | null
          transaction_ref?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          bank_details: Json
          wallet_id?: string | null
        }
        Update: {
          id?: string
          amount?: number
          status?: string
          processed_at?: string | null
          transaction_ref?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          bank_details?: Json
          wallet_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payout_requests_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "WALLETS"
            referencedColumns: ["ID"]
          },
        ]
      }
      whatsapp_message_queue: {
        Row: {
          id: string | null
          doctor_id: string | null
          patient_name: string | null
          phone: string
          message_type: string
          payload: Json
          status: string
          created_at: string
          sent_at: string | null
          expired_at: string | null
        }
        Insert: {
          id?: string | null
          doctor_id?: string | null
          patient_name?: string | null
          phone: string
          message_type: string
          payload?: Json
          status?: string
          created_at?: string
          sent_at?: string | null
          expired_at?: string | null
        }
        Update: {
          id?: string | null
          doctor_id?: string | null
          patient_name?: string | null
          phone?: string
          message_type?: string
          payload?: Json
          status?: string
          created_at?: string
          sent_at?: string | null
          expired_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_message_queue_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_ups: {
        Row: {
          id: string | null
          doctor_id: string | null
          patient_name: string
          patient_phone: string
          source: string
          booking_id: string | null
          queue_id: string | null
          follow_up_date: string
          notes: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string | null
          doctor_id?: string | null
          patient_name: string
          patient_phone: string
          source?: string
          booking_id?: string | null
          queue_id?: string | null
          follow_up_date: string
          notes?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string | null
          doctor_id?: string | null
          patient_name?: string
          patient_phone?: string
          source?: string
          booking_id?: string | null
          queue_id?: string | null
          follow_up_date?: string
          notes?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_queue_id_fkey"
            columns: ["queue_id"]
            isOneToOne: false
            referencedRelation: "clinic_queues"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_conversations: {
        Row: {
          id: string | null
          patient_id: string | null
          patient_phone: string
          patient_name: string | null
          last_message: string | null
          last_message_at: string | null
          unread_count: number | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string | null
          patient_id?: string | null
          patient_phone: string
          patient_name?: string | null
          last_message?: string | null
          last_message_at?: string | null
          unread_count?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string | null
          patient_id?: string | null
          patient_phone?: string
          patient_name?: string | null
          last_message?: string | null
          last_message_at?: string | null
          unread_count?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_messages: {
        Row: {
          id: string | null
          direction: string
          content: string
          media_url: string | null
          twilio_sid: string | null
          status: string | null
          created_at: string | null
        }
        Insert: {
          id?: string | null
          direction: string
          content: string
          media_url?: string | null
          twilio_sid?: string | null
          status?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string | null
          direction?: string
          content?: string
          media_url?: string | null
          twilio_sid?: string | null
          status?: string | null
          created_at?: string | null
        }
        Relationships: [
        ]
      }
      consultations: {
        Row: {
          id: string | null
          appointment_id: string | null
          appointment_source: string | null
          patient_id: string | null
          consent_given: boolean
          consent_timestamp: string | null
          consent_language: string | null
          started_at: string | null
          ended_at: string | null
          duration_seconds: number | null
          audio_file_path: string | null
          audio_deleted_at: string | null
          transcript: string | null
          transcript_language: string | null
          transcript_json: Json | null
          whisper_confidence: any | null
          soap_subjective: string | null
          soap_objective: string | null
          soap_assessment: string | null
          soap_plan: string | null
          chief_complaint: string | null
          history_present: string | null
          medicines_detected: Json | null
          conditions_detected: Json | null
          vitals_mentioned: Json | null
          tests_ordered: Json | null
          follow_up_days: number | null
          follow_up_date: string | null
          follow_up_notes: string | null
          patient_summary_hi: string | null
          patient_summary_sent: boolean | null
          notes_edited: boolean | null
          notes_finalized_at: string | null
          doctor_corrections: Json | null
          status: string | null
          error_message: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string | null
          appointment_id?: string | null
          appointment_source?: string | null
          patient_id?: string | null
          consent_given?: boolean
          consent_timestamp?: string | null
          consent_language?: string | null
          started_at?: string | null
          ended_at?: string | null
          duration_seconds?: number | null
          audio_file_path?: string | null
          audio_deleted_at?: string | null
          transcript?: string | null
          transcript_language?: string | null
          transcript_json?: Json | null
          whisper_confidence?: any | null
          soap_subjective?: string | null
          soap_objective?: string | null
          soap_assessment?: string | null
          soap_plan?: string | null
          chief_complaint?: string | null
          history_present?: string | null
          medicines_detected?: Json | null
          conditions_detected?: Json | null
          vitals_mentioned?: Json | null
          tests_ordered?: Json | null
          follow_up_days?: number | null
          follow_up_date?: string | null
          follow_up_notes?: string | null
          patient_summary_hi?: string | null
          patient_summary_sent?: boolean | null
          notes_edited?: boolean | null
          notes_finalized_at?: string | null
          doctor_corrections?: Json | null
          status?: string | null
          error_message?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string | null
          appointment_id?: string | null
          appointment_source?: string | null
          patient_id?: string | null
          consent_given?: boolean
          consent_timestamp?: string | null
          consent_language?: string | null
          started_at?: string | null
          ended_at?: string | null
          duration_seconds?: number | null
          audio_file_path?: string | null
          audio_deleted_at?: string | null
          transcript?: string | null
          transcript_language?: string | null
          transcript_json?: Json | null
          whisper_confidence?: any | null
          soap_subjective?: string | null
          soap_objective?: string | null
          soap_assessment?: string | null
          soap_plan?: string | null
          chief_complaint?: string | null
          history_present?: string | null
          medicines_detected?: Json | null
          conditions_detected?: Json | null
          vitals_mentioned?: Json | null
          tests_ordered?: Json | null
          follow_up_days?: number | null
          follow_up_date?: string | null
          follow_up_notes?: string | null
          patient_summary_hi?: string | null
          patient_summary_sent?: boolean | null
          notes_edited?: boolean | null
          notes_finalized_at?: string | null
          doctor_corrections?: Json | null
          status?: string | null
          error_message?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consultations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_logs: {
        Row: {
          id: string | null
          consultation_id: string | null
          patient_id: string | null
          doctor_id: string | null
          consent_given: boolean
          consent_at: string | null
          language: string | null
          ip_address: string | null
          user_agent: string | null
        }
        Insert: {
          id?: string | null
          consultation_id?: string | null
          patient_id?: string | null
          doctor_id?: string | null
          consent_given: boolean
          consent_at?: string | null
          language?: string | null
          ip_address?: string | null
          user_agent?: string | null
        }
        Update: {
          id?: string | null
          consultation_id?: string | null
          patient_id?: string | null
          doctor_id?: string | null
          consent_given?: boolean
          consent_at?: string | null
          language?: string | null
          ip_address?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consent_logs_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consent_logs_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consent_logs_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_settings: {
        Row: {
          clinic_id: string | null
          schedule_data: Json | null
          lunch_data: Json | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          clinic_id?: string | null
          schedule_data?: Json | null
          lunch_data?: Json | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          clinic_id?: string | null
          schedule_data?: Json | null
          lunch_data?: Json | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clinic_settings_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      update_updated_at_column: {
        Args: {
        }
        Returns: any
      }
      log_booking_commission: {
        Args: {
        }
        Returns: any
      }
      adjust_wallet_balance: {
        Args: {
          p_entity_id: string
          p_entity_type: string
          p_amount: number
          p_reason: string
          p_meta_cost: number
          p_meta_data: Json
        }
        Returns: any
      }
      process_booking_refund: {
        Args: {
          p_booking_id: string
          p_admin_id: string
          p_reason: string
        }
        Returns: any
      }
      generate_monthly_payouts: {
        Args: {
          p_year: number
          p_month: number
        }
        Returns: any
      }
      on_report_upload_notify: {
        Args: {
        }
        Returns: any
      }
      lock_slot_atomically: {
        Args: {
          p_slot_id: string
          p_patient_id: string
          p_expires_in_minutes: number
        }
        Returns: any
      }
      forecast_next_month_revenue: {
        Args: {
          p_hospital_id: string
        }
        Returns: any
      }
      enforce_subscription_marketplace: {
        Args: {
        }
        Returns: any
      }
      validate_wallet_transaction: {
        Args: {
        }
        Returns: any
      }
      update_search_vector: {
        Args: {
        }
        Returns: any
      }
      increment_verify_attempts: {
        Args: {
          log_id: string
        }
        Returns: any
      }
      is_platform_admin: {
        Args: {
        }
        Returns: any
      }
      is_hospital_admin: {
        Args: {
        }
        Returns: any
      }
      is_clinic_admin: {
        Args: {
        }
        Returns: any
      }
      get_auth_tenant_id: {
        Args: {
        }
        Returns: any
      }
      get_auth_hospital_id: {
        Args: {
        }
        Returns: any
      }
      get_auth_doctor_id: {
        Args: {
        }
        Returns: any
      }
      log_medical_access: {
        Args: {
          p_entity_type: string
          p_entity_id: string
          p_patient_id: string
          p_accessor_role: string
          p_ip_address: string
        }
        Returns: any
      }
      check_for_security_anomalies: {
        Args: {
        }
        Returns: any
      }
      is_member_of_tenant: {
        Args: {
          p_tenant_id: string
        }
        Returns: any
      }
      log_medical_access_auto: {
        Args: {
        }
        Returns: any
      }
      get_admin_dashboard_stats: {
        Args: {
        }
        Returns: any
      }
      generate_slots_from_templates: {
        Args: {
          p_hospital_id: string
          p_days_ahead: number
        }
        Returns: any
      }
      log_audit_event: {
        Args: {
        }
        Returns: any
      }
      get_auth_role: {
        Args: {
        }
        Returns: any
      }
      handle_new_auth_user: {
        Args: {
        }
        Returns: any
      }
      custom_access_token_hook: {
        Args: {
          event: Json
        }
        Returns: any
      }
      sms_otp_hook: {
        Args: {
          event: Json
        }
        Returns: any
      }
      deduct_wallet_credit: {
        Args: {
          p_wallet_id: string
          p_amount: number
          p_description: string
          p_clinic_id: string
          p_doctor_id: string
          p_patient_name: string
          p_message_type: string
        }
        Returns: any
      }
      get_next_token: {
        Args: {
          p_clinic_id: string
          p_doctor_id: string
          p_prefix: string
        }
        Returns: any
      }
      get_next_token_formatted: {
        Args: {
          p_clinic_id: string
          p_doctor_id: string
          p_prefix: string
        }
        Returns: any
      }
      enroll_walkin_patient: {
        Args: {
          p_clinic_id: string
          p_doctor_id: string
          p_name: string
          p_phone: string
          p_age: number
          p_gender: string
          p_payment_mode: string
          p_consultation_fee: number
        }
        Returns: any
      }
      get_clinic_dashboard_stats: {
        Args: {
          p_clinic_id: string
        }
        Returns: any
      }
      get_todays_appointments: {
        Args: {
          p_clinic_id: string
        }
        Returns: any
      }
      get_clinic_revenue_report: {
        Args: {
          p_clinic_id: string
          p_date_from: string
          p_date_to: string
        }
        Returns: any
      }
      sync_clinic_patients: {
        Args: {
          p_clinic_id: string
        }
        Returns: any
      }
      update_consultations_updated_at: {
        Args: {
        }
        Returns: any
      }
      get_doctor_consultations: {
        Args: {
          p_doctor_id: string
          p_limit: number
          p_offset: number
        }
        Returns: any
      }
      update_clinic_settings_updated_at: {
        Args: {
        }
        Returns: any
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
