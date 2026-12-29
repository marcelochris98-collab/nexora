export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      account_deletion_requests: {
        Row: {
          requested_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          requested_at?: string;
          user_id: string;
        };
        Update: {
          requested_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "account_deletion_requests_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          correlation_id: string | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: string;
          new_state: Json | null;
          previous_state: Json | null;
          reason: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          correlation_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type: string;
          id?: string;
          new_state?: Json | null;
          previous_state?: Json | null;
          reason?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          correlation_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
          new_state?: Json | null;
          previous_state?: Json | null;
          reason?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      career_goals: {
        Row: {
          description: string | null;
          id: string;
          profile_id: string;
          status: string;
          target_date: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          id?: string;
          profile_id: string;
          status: string;
          target_date?: string | null;
          title: string;
        };
        Update: {
          description?: string | null;
          id?: string;
          profile_id?: string;
          status?: string;
          target_date?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "career_goals_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "professional_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          id: string;
          is_active: boolean;
          name: string;
          parent_id: string | null;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          is_active?: boolean;
          name: string;
          parent_id?: string | null;
          slug: string;
        };
        Update: {
          id?: string;
          is_active?: boolean;
          name?: string;
          parent_id?: string | null;
          slug?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      commercial_agreements: {
        Row: {
          agreed_at: string;
          agreed_by: string;
          commission_rate: number;
          evidence_path: string | null;
          id: string;
          payer_id: string;
          proposal_id: string;
          terms_version: string;
        };
        ComputedFields: never;
        Insert: {
          agreed_at?: string;
          agreed_by: string;
          commission_rate: number;
          evidence_path?: string | null;
          id?: string;
          payer_id: string;
          proposal_id: string;
          terms_version: string;
        };
        Update: {
          agreed_at?: string;
          agreed_by?: string;
          commission_rate?: number;
          evidence_path?: string | null;
          id?: string;
          payer_id?: string;
          proposal_id?: string;
          terms_version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "commercial_agreements_agreed_by_fkey";
            columns: ["agreed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commercial_agreements_payer_id_fkey";
            columns: ["payer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commercial_agreements_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: true;
            referencedRelation: "admin_service_proposals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commercial_agreements_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposal_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commercial_agreements_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposals";
            referencedColumns: ["id"];
          },
        ];
      };
      commercial_prospects: {
        Row: {
          category_id: string | null;
          company_id: string | null;
          consent_at: string | null;
          contact_email: string | null;
          contact_name: string | null;
          contact_phone: string | null;
          created_at: string;
          id: string;
          next_followup_at: string | null;
          owner_id: string;
          stage: string;
        };
        ComputedFields: never;
        Insert: {
          category_id?: string | null;
          company_id?: string | null;
          consent_at?: string | null;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          id?: string;
          next_followup_at?: string | null;
          owner_id: string;
          stage: string;
        };
        Update: {
          category_id?: string | null;
          company_id?: string | null;
          consent_at?: string | null;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          id?: string;
          next_followup_at?: string | null;
          owner_id?: string;
          stage?: string;
        };
        Relationships: [
          {
            foreignKeyName: "commercial_prospects_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commercial_prospects_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commercial_prospects_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      commissions: {
        Row: {
          agreed_at: string;
          assignment_id: string;
          base_amount: number;
          commission_amount: number;
          commission_rate: number;
          currency: string;
          due_at: string | null;
          id: string;
          payer_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          agreed_at: string;
          assignment_id: string;
          base_amount: number;
          commission_amount: number;
          commission_rate: number;
          currency?: string;
          due_at?: string | null;
          id?: string;
          payer_id: string;
          status: string;
        };
        Update: {
          agreed_at?: string;
          assignment_id?: string;
          base_amount?: number;
          commission_amount?: number;
          commission_rate?: number;
          currency?: string;
          due_at?: string | null;
          id?: string;
          payer_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "commissions_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: true;
            referencedRelation: "admin_commissions";
            referencedColumns: ["assignment_id"];
          },
          {
            foreignKeyName: "commissions_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: true;
            referencedRelation: "admin_service_assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commissions_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: true;
            referencedRelation: "service_assignment_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commissions_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: true;
            referencedRelation: "service_assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commissions_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: true;
            referencedRelation: "service_mission_followup";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commissions_payer_id_fkey";
            columns: ["payer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      companies: {
        Row: {
          category_id: string | null;
          created_at: string;
          description: string | null;
          id: string;
          location_id: string | null;
          logo_path: string | null;
          name: string;
          slug: string;
          verification_status: string;
          website_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          location_id?: string | null;
          logo_path?: string | null;
          name: string;
          slug: string;
          verification_status: string;
          website_url?: string | null;
        };
        Update: {
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          location_id?: string | null;
          logo_path?: string | null;
          name?: string;
          slug?: string;
          verification_status?: string;
          website_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "companies_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "companies_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      company_application_channels: {
        Row: {
          acceptance_status: string;
          channel_type: string;
          company_id: string;
          contact_email: string | null;
          id: string;
          official_url: string | null;
          source_url: string | null;
          verified_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          acceptance_status: string;
          channel_type: string;
          company_id: string;
          contact_email?: string | null;
          id?: string;
          official_url?: string | null;
          source_url?: string | null;
          verified_at?: string | null;
        };
        Update: {
          acceptance_status?: string;
          channel_type?: string;
          company_id?: string;
          contact_email?: string | null;
          id?: string;
          official_url?: string | null;
          source_url?: string | null;
          verified_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "company_application_channels_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      company_members: {
        Row: {
          company_id: string;
          membership_role: string;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          membership_role: string;
          status: string;
          user_id: string;
        };
        Update: {
          company_id?: string;
          membership_role?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "company_members_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "company_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      educations: {
        Row: {
          completed_on: string | null;
          degree: string;
          description: string | null;
          field_of_study: string | null;
          id: string;
          institution: string;
          profile_id: string;
          started_on: string | null;
        };
        ComputedFields: never;
        Insert: {
          completed_on?: string | null;
          degree: string;
          description?: string | null;
          field_of_study?: string | null;
          id?: string;
          institution: string;
          profile_id: string;
          started_on?: string | null;
        };
        Update: {
          completed_on?: string | null;
          degree?: string;
          description?: string | null;
          field_of_study?: string | null;
          id?: string;
          institution?: string;
          profile_id?: string;
          started_on?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "educations_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "professional_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      job_bookmarks: {
        Row: {
          created_at: string;
          job_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          job_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          job_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "job_bookmarks_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "job_offers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_bookmarks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      job_offers: {
        Row: {
          application_url: string | null;
          category_id: string;
          company_id: string | null;
          contract_type: string;
          created_at: string;
          created_by: string;
          currency: string;
          description: string;
          education_level: string | null;
          experience_level: string;
          experience_min_months: number | null;
          expires_at: string | null;
          id: string;
          location_id: string | null;
          published_at: string | null;
          requirements: string | null;
          salary_max: number | null;
          salary_min: number | null;
          salary_period: string | null;
          slug: string;
          source_id: string | null;
          source_reference: string | null;
          source_url: string | null;
          status: string;
          title: string;
          updated_at: string;
          verified_at: string | null;
          work_mode: string;
        };
        ComputedFields: never;
        Insert: {
          application_url?: string | null;
          category_id: string;
          company_id?: string | null;
          contract_type: string;
          created_at?: string;
          created_by: string;
          currency?: string;
          description: string;
          education_level?: string | null;
          experience_level: string;
          experience_min_months?: number | null;
          expires_at?: string | null;
          id?: string;
          location_id?: string | null;
          published_at?: string | null;
          requirements?: string | null;
          salary_max?: number | null;
          salary_min?: number | null;
          salary_period?: string | null;
          slug: string;
          source_id?: string | null;
          source_reference?: string | null;
          source_url?: string | null;
          status: string;
          title: string;
          updated_at?: string;
          verified_at?: string | null;
          work_mode: string;
        };
        Update: {
          application_url?: string | null;
          category_id?: string;
          company_id?: string | null;
          contract_type?: string;
          created_at?: string;
          created_by?: string;
          currency?: string;
          description?: string;
          education_level?: string | null;
          experience_level?: string;
          experience_min_months?: number | null;
          expires_at?: string | null;
          id?: string;
          location_id?: string | null;
          published_at?: string | null;
          requirements?: string | null;
          salary_max?: number | null;
          salary_min?: number | null;
          salary_period?: string | null;
          slug?: string;
          source_id?: string | null;
          source_reference?: string | null;
          source_url?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
          verified_at?: string | null;
          work_mode?: string;
        };
        Relationships: [
          {
            foreignKeyName: "job_offers_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_offers_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_offers_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_offers_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_offers_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "job_sources";
            referencedColumns: ["id"];
          },
        ];
      };
      job_sources: {
        Row: {
          authorization_status: string;
          base_url: string | null;
          id: string;
          is_active: boolean;
          name: string;
          source_type: string;
        };
        ComputedFields: never;
        Insert: {
          authorization_status: string;
          base_url?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          source_type: string;
        };
        Update: {
          authorization_status?: string;
          base_url?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          source_type?: string;
        };
        Relationships: [];
      };
      job_status_history: {
        Row: {
          changed_by: string | null;
          created_at: string;
          id: string;
          job_id: string;
          new_status: string;
          previous_status: string | null;
          reason: string | null;
        };
        ComputedFields: never;
        Insert: {
          changed_by?: string | null;
          created_at?: string;
          id?: string;
          job_id: string;
          new_status: string;
          previous_status?: string | null;
          reason?: string | null;
        };
        Update: {
          changed_by?: string | null;
          created_at?: string;
          id?: string;
          job_id?: string;
          new_status?: string;
          previous_status?: string | null;
          reason?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "job_status_history_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_status_history_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "job_offers";
            referencedColumns: ["id"];
          },
        ];
      };
      locations: {
        Row: {
          country_code: string;
          id: string;
          name: string;
          parent_id: string | null;
          type: string;
        };
        ComputedFields: never;
        Insert: {
          country_code: string;
          id?: string;
          name: string;
          parent_id?: string | null;
          type: string;
        };
        Update: {
          country_code?: string;
          id?: string;
          name?: string;
          parent_id?: string | null;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "locations_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          message: string;
          metadata: Json | null;
          read_at: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          message: string;
          metadata?: Json | null;
          read_at?: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          message?: string;
          metadata?: Json | null;
          read_at?: string | null;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_records: {
        Row: {
          amount: number;
          commission_id: string;
          created_at: string;
          external_reference: string | null;
          id: string;
          operation_id: string | null;
          paid_at: string | null;
          payment_method: string;
          recorded_by: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          commission_id: string;
          created_at?: string;
          external_reference?: string | null;
          id?: string;
          operation_id?: string | null;
          paid_at?: string | null;
          payment_method: string;
          recorded_by: string;
          status: string;
        };
        Update: {
          amount?: number;
          commission_id?: string;
          created_at?: string;
          external_reference?: string | null;
          id?: string;
          operation_id?: string | null;
          paid_at?: string | null;
          payment_method?: string;
          recorded_by?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payment_records_commission_id_fkey";
            columns: ["commission_id"];
            isOneToOne: false;
            referencedRelation: "admin_commissions";
            referencedColumns: ["commission_id"];
          },
          {
            foreignKeyName: "payment_records_commission_id_fkey";
            columns: ["commission_id"];
            isOneToOne: false;
            referencedRelation: "commissions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_records_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      portfolio_projects: {
        Row: {
          completed_on: string | null;
          description: string | null;
          id: string;
          image_path: string | null;
          profile_id: string;
          project_url: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          completed_on?: string | null;
          description?: string | null;
          id?: string;
          image_path?: string | null;
          profile_id: string;
          project_url?: string | null;
          title: string;
        };
        Update: {
          completed_on?: string | null;
          description?: string | null;
          id?: string;
          image_path?: string | null;
          profile_id?: string;
          project_url?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "portfolio_projects_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "professional_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      professional_documents: {
        Row: {
          created_at: string;
          document_type: string;
          id: string;
          original_name: string;
          profile_id: string;
          storage_path: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          document_type: string;
          id?: string;
          original_name: string;
          profile_id: string;
          storage_path: string;
          visibility: string;
        };
        Update: {
          created_at?: string;
          document_type?: string;
          id?: string;
          original_name?: string;
          profile_id?: string;
          storage_path?: string;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "professional_documents_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "professional_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      professional_experiences: {
        Row: {
          description: string | null;
          ended_on: string | null;
          id: string;
          organization_name: string;
          position: string;
          profile_id: string;
          started_on: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          ended_on?: string | null;
          id?: string;
          organization_name: string;
          position: string;
          profile_id: string;
          started_on: string;
        };
        Update: {
          description?: string | null;
          ended_on?: string | null;
          id?: string;
          organization_name?: string;
          position?: string;
          profile_id?: string;
          started_on?: string;
        };
        Relationships: [
          {
            foreignKeyName: "professional_experiences_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "professional_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      professional_profiles: {
        Row: {
          availability: string;
          bio: string | null;
          created_at: string;
          headline: string;
          id: string;
          portfolio_url: string | null;
          professional_domain: string | null;
          slug: string;
          updated_at: string;
          user_id: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          availability: string;
          bio?: string | null;
          created_at?: string;
          headline: string;
          id?: string;
          portfolio_url?: string | null;
          professional_domain?: string | null;
          slug: string;
          updated_at?: string;
          user_id?: string;
          visibility?: string;
        };
        Update: {
          availability?: string;
          bio?: string | null;
          created_at?: string;
          headline?: string;
          id?: string;
          portfolio_url?: string | null;
          professional_domain?: string | null;
          slug?: string;
          updated_at?: string;
          user_id?: string;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "professional_profiles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      professional_references: {
        Row: {
          assignment_id: string;
          author_id: string;
          confirmed_at: string | null;
          content: string;
          created_at: string;
          id: string;
          revoked_at: string | null;
          status: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          author_id: string;
          confirmed_at?: string | null;
          content: string;
          created_at?: string;
          id?: string;
          revoked_at?: string | null;
          status: string;
          visibility: string;
        };
        Update: {
          assignment_id?: string;
          author_id?: string;
          confirmed_at?: string | null;
          content?: string;
          created_at?: string;
          id?: string;
          revoked_at?: string | null;
          status?: string;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "professional_references_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "admin_commissions";
            referencedColumns: ["assignment_id"];
          },
          {
            foreignKeyName: "professional_references_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "admin_service_assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "professional_references_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "service_assignment_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "professional_references_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "service_assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "professional_references_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "service_mission_followup";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "professional_references_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_skills: {
        Row: {
          proficiency_level: number | null;
          profile_id: string;
          skill_id: string;
        };
        ComputedFields: never;
        Insert: {
          proficiency_level?: number | null;
          profile_id: string;
          skill_id: string;
        };
        Update: {
          proficiency_level?: number | null;
          profile_id?: string;
          skill_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_skills_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "professional_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_skills_skill_id_fkey";
            columns: ["skill_id"];
            isOneToOne: false;
            referencedRelation: "skills";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          created_at: string;
          first_name: string;
          id: string;
          last_name: string;
          location_id: string | null;
          phone: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          created_at?: string;
          first_name: string;
          id: string;
          last_name: string;
          location_id?: string | null;
          phone?: string | null;
          status: string;
          updated_at?: string;
        };
        Update: {
          avatar_path?: string | null;
          created_at?: string;
          first_name?: string;
          id?: string;
          last_name?: string;
          location_id?: string | null;
          phone?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      prospect_activities: {
        Row: {
          activity_type: string;
          actor_id: string;
          created_at: string;
          id: string;
          notes: string | null;
          outcome: string | null;
          prospect_id: string;
        };
        ComputedFields: never;
        Insert: {
          activity_type: string;
          actor_id: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          outcome?: string | null;
          prospect_id: string;
        };
        Update: {
          activity_type?: string;
          actor_id?: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          outcome?: string | null;
          prospect_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "prospect_activities_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "prospect_activities_prospect_id_fkey";
            columns: ["prospect_id"];
            isOneToOne: false;
            referencedRelation: "commercial_prospects";
            referencedColumns: ["id"];
          },
        ];
      };
      reports: {
        Row: {
          created_at: string;
          description: string | null;
          handled_at: string | null;
          handled_by: string | null;
          id: string;
          job_id: string | null;
          reason: string;
          reported_user_id: string | null;
          reporter_id: string;
          service_request_id: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          job_id?: string | null;
          reason: string;
          reported_user_id?: string | null;
          reporter_id: string;
          service_request_id?: string | null;
          status: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          job_id?: string | null;
          reason?: string;
          reported_user_id?: string | null;
          reporter_id?: string;
          service_request_id?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reports_handled_by_fkey";
            columns: ["handled_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "job_offers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reported_user_id_fkey";
            columns: ["reported_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_service_request_id_fkey";
            columns: ["service_request_id"];
            isOneToOne: false;
            referencedRelation: "public_service_missions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_service_request_id_fkey";
            columns: ["service_request_id"];
            isOneToOne: false;
            referencedRelation: "service_request_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_service_request_id_fkey";
            columns: ["service_request_id"];
            isOneToOne: false;
            referencedRelation: "service_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      roles: {
        Row: {
          code: string;
          id: string;
          label: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          id?: string;
          label: string;
        };
        Update: {
          code?: string;
          id?: string;
          label?: string;
        };
        Relationships: [];
      };
      service_assignments: {
        Row: {
          actual_started_at: string | null;
          agreed_amount: number;
          assigned_at: string | null;
          assigned_by: string;
          completed_at: string | null;
          completion_confirmed_at: string | null;
          completion_status: string;
          currency: string;
          expected_end_at: string | null;
          id: string;
          proposal_id: string;
          request_id: string;
          started_at: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          actual_started_at?: string | null;
          agreed_amount: number;
          assigned_at?: string | null;
          assigned_by: string;
          completed_at?: string | null;
          completion_confirmed_at?: string | null;
          completion_status: string;
          currency?: string;
          expected_end_at?: string | null;
          id?: string;
          proposal_id: string;
          request_id: string;
          started_at?: string | null;
          status: string;
        };
        Update: {
          actual_started_at?: string | null;
          agreed_amount?: number;
          assigned_at?: string | null;
          assigned_by?: string;
          completed_at?: string | null;
          completion_confirmed_at?: string | null;
          completion_status?: string;
          currency?: string;
          expected_end_at?: string | null;
          id?: string;
          proposal_id?: string;
          request_id?: string;
          started_at?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_assignments_assigned_by_fkey";
            columns: ["assigned_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: true;
            referencedRelation: "admin_service_proposals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposal_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "public_service_missions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_request_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_requests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_proposal_fk";
            columns: ["request_id", "proposal_id"];
            isOneToOne: true;
            referencedRelation: "admin_service_proposals";
            referencedColumns: ["request_id", "id"];
          },
          {
            foreignKeyName: "service_assignments_request_proposal_fk";
            columns: ["request_id", "proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposal_workspace";
            referencedColumns: ["request_id", "id"];
          },
          {
            foreignKeyName: "service_assignments_request_proposal_fk";
            columns: ["request_id", "proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposals";
            referencedColumns: ["request_id", "id"];
          },
        ];
      };
      service_completion_records: {
        Row: {
          assignment_id: string;
          decided_at: string | null;
          decided_by: string | null;
          decision: string;
          evidence_path: string | null;
          id: string;
          reason: string | null;
          submitted_at: string;
          submitted_by: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          decided_at?: string | null;
          decided_by?: string | null;
          decision?: string;
          evidence_path?: string | null;
          id?: string;
          reason?: string | null;
          submitted_at?: string;
          submitted_by?: string;
        };
        Update: {
          assignment_id?: string;
          decided_at?: string | null;
          decided_by?: string | null;
          decision?: string;
          evidence_path?: string | null;
          id?: string;
          reason?: string | null;
          submitted_at?: string;
          submitted_by?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_completion_records_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "admin_commissions";
            referencedColumns: ["assignment_id"];
          },
          {
            foreignKeyName: "service_completion_records_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "admin_service_assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_completion_records_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "service_assignment_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_completion_records_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "service_assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_completion_records_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "service_mission_followup";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_completion_records_decided_by_fkey";
            columns: ["decided_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_completion_records_submitted_by_fkey";
            columns: ["submitted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      service_proposals: {
        Row: {
          created_at: string;
          estimated_duration_days: number | null;
          id: string;
          message: string;
          proposed_amount: number | null;
          provider_id: string;
          request_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          estimated_duration_days?: number | null;
          id?: string;
          message: string;
          proposed_amount?: number | null;
          provider_id: string;
          request_id: string;
          status?: string;
        };
        Update: {
          created_at?: string;
          estimated_duration_days?: number | null;
          id?: string;
          message?: string;
          proposed_amount?: number | null;
          provider_id?: string;
          request_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_proposals_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "professional_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_proposals_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "public_service_missions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_proposals_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_request_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_proposals_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      service_requests: {
        Row: {
          beginner_accepted: boolean | null;
          budget_max: number | null;
          budget_min: number | null;
          category_id: string;
          client_id: string;
          company_id: string | null;
          created_at: string;
          currency: string;
          deadline: string | null;
          description: string;
          expected_deliverables: string | null;
          id: string;
          location_id: string | null;
          prospect_id: string | null;
          published_at: string | null;
          status: string;
          title: string;
          updated_at: string;
          work_mode: string;
        };
        ComputedFields: never;
        Insert: {
          beginner_accepted?: boolean | null;
          budget_max?: number | null;
          budget_min?: number | null;
          category_id: string;
          client_id?: string;
          company_id?: string | null;
          created_at?: string;
          currency?: string;
          deadline?: string | null;
          description: string;
          expected_deliverables?: string | null;
          id?: string;
          location_id?: string | null;
          prospect_id?: string | null;
          published_at?: string | null;
          status?: string;
          title: string;
          updated_at?: string;
          work_mode: string;
        };
        Update: {
          beginner_accepted?: boolean | null;
          budget_max?: number | null;
          budget_min?: number | null;
          category_id?: string;
          client_id?: string;
          company_id?: string | null;
          created_at?: string;
          currency?: string;
          deadline?: string | null;
          description?: string;
          expected_deliverables?: string | null;
          id?: string;
          location_id?: string | null;
          prospect_id?: string | null;
          published_at?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
          work_mode?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_requests_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_requests_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_requests_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_requests_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_requests_prospect_id_fkey";
            columns: ["prospect_id"];
            isOneToOne: false;
            referencedRelation: "commercial_prospects";
            referencedColumns: ["id"];
          },
        ];
      };
      service_shortlists: {
        Row: {
          created_at: string;
          id: string;
          proposal_id: string;
          request_id: string;
          selected_by: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          proposal_id: string;
          request_id: string;
          selected_by: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          proposal_id?: string;
          request_id?: string;
          selected_by?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_shortlists_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: false;
            referencedRelation: "admin_service_proposals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_shortlists_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: false;
            referencedRelation: "service_proposal_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_shortlists_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: false;
            referencedRelation: "service_proposals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_shortlists_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "public_service_missions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_shortlists_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_request_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_shortlists_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_requests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_shortlists_request_proposal_fk";
            columns: ["request_id", "proposal_id"];
            isOneToOne: true;
            referencedRelation: "admin_service_proposals";
            referencedColumns: ["request_id", "id"];
          },
          {
            foreignKeyName: "service_shortlists_request_proposal_fk";
            columns: ["request_id", "proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposal_workspace";
            referencedColumns: ["request_id", "id"];
          },
          {
            foreignKeyName: "service_shortlists_request_proposal_fk";
            columns: ["request_id", "proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposals";
            referencedColumns: ["request_id", "id"];
          },
          {
            foreignKeyName: "service_shortlists_selected_by_fkey";
            columns: ["selected_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      service_status_history: {
        Row: {
          changed_by: string | null;
          created_at: string;
          id: string;
          new_status: string;
          previous_status: string | null;
          reason: string | null;
          request_id: string;
        };
        ComputedFields: never;
        Insert: {
          changed_by?: string | null;
          created_at?: string;
          id?: string;
          new_status: string;
          previous_status?: string | null;
          reason?: string | null;
          request_id: string;
        };
        Update: {
          changed_by?: string | null;
          created_at?: string;
          id?: string;
          new_status?: string;
          previous_status?: string | null;
          reason?: string | null;
          request_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_status_history_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_status_history_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "public_service_missions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_status_history_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_request_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_status_history_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      skills: {
        Row: {
          category_id: string | null;
          id: string;
          name: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          category_id?: string | null;
          id?: string;
          name: string;
          slug: string;
        };
        Update: {
          category_id?: string | null;
          id?: string;
          name?: string;
          slug?: string;
        };
        Relationships: [
          {
            foreignKeyName: "skills_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      user_consents: {
        Row: {
          consent_type: string;
          granted_at: string;
          id: string;
          policy_version: string;
          user_id: string;
          withdrawn_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          consent_type: string;
          granted_at?: string;
          id?: string;
          policy_version: string;
          user_id: string;
          withdrawn_at?: string | null;
        };
        Update: {
          consent_type?: string;
          granted_at?: string;
          id?: string;
          policy_version?: string;
          user_id?: string;
          withdrawn_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "user_consents_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          assigned_at: string;
          role_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          assigned_at?: string;
          role_id: string;
          user_id: string;
        };
        Update: {
          assigned_at?: string;
          role_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_roles_role_id_fkey";
            columns: ["role_id"];
            isOneToOne: false;
            referencedRelation: "roles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_roles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      admin_commissions: {
        Row: {
          agreed_at: string;
          assigned_at: string | null;
          assignment_id: string;
          base_amount: number;
          commission_amount: number | null;
          commission_id: string | null;
          commission_rate: number;
          due_at: string | null;
          mission_status: string;
          payer: string | null;
          payer_name: string | null;
          received: number | null;
          status: string | null;
          terms_version: string;
          title: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
      admin_service_assignments: {
        Row: {
          agreed_amount: number;
          assigned_at: string | null;
          expected_end_at: string | null;
          id: string;
          proposal_id: string;
          provider_name: string | null;
          request_id: string;
          request_title: string;
          started_at: string | null;
          status: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "service_assignments_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: true;
            referencedRelation: "admin_service_proposals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposal_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_proposal_id_fkey";
            columns: ["proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "public_service_missions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_request_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_requests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_proposal_fk";
            columns: ["request_id", "proposal_id"];
            isOneToOne: true;
            referencedRelation: "admin_service_proposals";
            referencedColumns: ["request_id", "id"];
          },
          {
            foreignKeyName: "service_assignments_request_proposal_fk";
            columns: ["request_id", "proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposal_workspace";
            referencedColumns: ["request_id", "id"];
          },
          {
            foreignKeyName: "service_assignments_request_proposal_fk";
            columns: ["request_id", "proposal_id"];
            isOneToOne: true;
            referencedRelation: "service_proposals";
            referencedColumns: ["request_id", "id"];
          },
        ];
      };
      admin_service_proposals: {
        Row: {
          agreed_at: string | null;
          agreement_id: string | null;
          availability: string;
          bio: string | null;
          commission_rate: number | null;
          created_at: string;
          estimated_duration_days: number | null;
          evidence_path: string | null;
          experiences: Json | null;
          headline: string;
          id: string;
          message: string;
          payer: string | null;
          proposed_amount: number | null;
          provider_name: string | null;
          request_id: string;
          request_status: string;
          request_title: string;
          shortlisted_at: string | null;
          signatory: string | null;
          skills: string[] | null;
          status: string;
          terms_version: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "service_proposals_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "public_service_missions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_proposals_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_request_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_proposals_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      public_service_missions: {
        Row: {
          beginner_accepted: boolean | null;
          budget_max: number | null;
          budget_min: number | null;
          category_name: string | null;
          category_slug: string | null;
          city_id: string | null;
          deadline: string | null;
          description: string;
          expected_deliverables: string | null;
          id: string;
          location_name: string | null;
          published_at: string | null;
          status: string;
          title: string;
          work_mode: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      service_assignment_workspace: {
        Row: {
          agreed_amount: number;
          assigned_at: string | null;
          description: string;
          expected_deliverables: string | null;
          expected_end_at: string | null;
          id: string;
          is_client: boolean | null;
          is_provider: boolean | null;
          request_id: string;
          request_title: string;
          started_at: string | null;
          status: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "public_service_missions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_request_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      service_mission_followup: {
        Row: {
          actual_started_at: string | null;
          agreed_amount: number;
          assigned_at: string | null;
          client_name: string | null;
          completed_at: string | null;
          completion_confirmed_at: string | null;
          completion_status: string;
          description: string;
          expected_deliverables: string | null;
          expected_end_at: string | null;
          id: string;
          is_admin: boolean | null;
          is_client: boolean | null;
          is_provider: boolean | null;
          provider_name: string | null;
          request_id: string;
          request_title: string;
          started_at: string | null;
          status: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "public_service_missions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_request_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_assignments_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      service_proposal_workspace: {
        Row: {
          created_at: string;
          estimated_duration_days: number | null;
          id: string;
          message: string;
          proposed_amount: number | null;
          request_id: string;
          request_status: string;
          request_title: string;
          status: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "service_proposals_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "public_service_missions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_proposals_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_request_workspace";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_proposals_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "service_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      service_request_workspace: {
        Row: {
          beginner_accepted: boolean | null;
          budget_max: number | null;
          budget_min: number | null;
          category_id: string;
          category_name: string;
          client_id: string;
          client_name: string | null;
          company_id: string | null;
          company_name: string | null;
          created_at: string;
          currency: string;
          deadline: string | null;
          description: string;
          expected_deliverables: string | null;
          id: string;
          location_id: string | null;
          location_name: string | null;
          published_at: string | null;
          status: string;
          title: string;
          updated_at: string;
          work_mode: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "service_requests_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_requests_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_requests_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_requests_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      assign_service_mission: {
        Args: {
          agreement_id: string;
          amount: number;
          candidate_id: string;
          mission_id: string;
          planned_end?: string;
          planned_start?: string;
        };
        Returns: string;
      };
      create_professional_reference: {
        Args: { p_assignment_id: string; p_content: string };
        Returns: string;
      };
      decide_professional_reference: {
        Args: { p_action: string; p_reference_id: string };
        Returns: undefined;
      };
      decide_service_proposal: {
        Args: {
          candidate_id: string;
          decision: string;
          mission_id: string;
          reason?: string;
        };
        Returns: undefined;
      };
      edit_own_career_project: {
        Args: {
          p_change_image?: boolean;
          p_completed_on?: string;
          p_delete?: boolean;
          p_description?: string;
          p_id: string;
          p_image_path?: string;
          p_project_url?: string;
          p_title?: string;
        };
        Returns: string;
      };
      get_public_job_application: {
        Args: { job_slug: string };
        Returns: string;
      };
      handle_admin_job_report: {
        Args: { decision: string; reason?: string; report_id: string };
        Returns: undefined;
      };
      list_company_official_channels: {
        Args: { company_slug: string };
        Returns: {
          acceptance_status: string;
          official_url: string;
          verified_at: string;
        }[];
      };
      list_public_job_companies: {
        Args: { company_ids: string[] };
        Returns: {
          id: string;
          name: string;
        }[];
      };
      list_public_job_filter_values: {
        Args: Record<PropertyKey, never>;
        Returns: {
          field: string;
          value: string;
        }[];
      };
      moderate_admin_job_offer: {
        Args: {
          expected_updated_at: string;
          job_id: string;
          operation: string;
          reason?: string;
        };
        Returns: undefined;
      };
      open_commission: {
        Args: { p_assignment: string; p_due: string };
        Returns: string;
      };
      read_mission_commission: {
        Args: { p_assignment: string };
        Returns: {
          amount: number;
          due_at: string;
          payer: string;
          rate: number;
          received: number;
          state: string;
        }[];
      };
      read_own_career_domain: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      read_own_career_portfolio_images: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          image_path: string;
        }[];
      };
      read_own_mission_history: {
        Args: Record<PropertyKey, never>;
        Returns: {
          assignment_id: string;
          category_name: string;
          completed_at: string;
          reference_confirmed_at: string;
          reference_content: string;
          reference_id: string;
          reference_status: string;
          reference_visibility: string;
          request_id: string;
          started_at: string;
          title: string;
        }[];
      };
      read_own_professional_profile: {
        Args: Record<PropertyKey, never>;
        Returns: {
          availability: string;
          bio: string;
          headline: string;
          id: string;
          portfolio_url: string;
          visibility: string;
        }[];
      };
      read_own_reference: {
        Args: { p_assignment_id: string };
        Returns: {
          confirmed_at: string;
          content: string;
          id: string;
          revoked_at: string;
          status: string;
          visibility: string;
        }[];
      };
      read_own_referenceable_missions: {
        Args: Record<PropertyKey, never>;
        Returns: {
          assignment_id: string;
          category_name: string;
          completed_at: string;
          title: string;
        }[];
      };
      read_public_mission_history: {
        Args: { p_profile_id: string };
        Returns: {
          assignment_id: string;
          category_name: string;
          completed_at: string;
          description: string;
          reference_author: string;
          reference_confirmed_at: string;
          reference_content: string;
          started_at: string;
          title: string;
        }[];
      };
      read_public_passport_identity: {
        Args: { p_slug: string };
        Returns: {
          bio: string;
          full_name: string;
          headline: string;
          location_name: string;
          portfolio_url: string;
          profile_id: string;
        }[];
      };
      record_commission_payment: {
        Args: {
          p_amount: number;
          p_commission: string;
          p_method: string;
          p_operation: string;
          p_paid: string;
          p_reference?: string;
        };
        Returns: string;
      };
      record_prospect_activity: {
        Args: { p_data: Json; p_id?: string };
        Returns: string;
      };
      record_service_agreement: {
        Args: {
          candidate_id: string;
          evidence?: string;
          mission_id: string;
          payer: string;
          rate: number;
          signatory: string;
          signed_at: string;
          verified: boolean;
          version: string;
        };
        Returns: string;
      };
      report_public_job: {
        Args: {
          job_slug: string;
          report_description?: string;
          report_reason: string;
        };
        Returns: string;
      };
      save_admin_job_offer: {
        Args: { expected_updated_at?: string; fields?: Json; job_id?: string };
        Returns: string;
      };
      save_own_career_information: {
        Args: {
          p_availability: string;
          p_bio: string;
          p_headline: string;
          p_location_id?: string;
          p_portfolio_url: string;
          p_professional_domain?: string;
          p_visibility: string;
        };
        Returns: string;
      };
      save_own_professional_profile: {
        Args: {
          p_availability: string;
          p_bio: string;
          p_headline: string;
          p_portfolio_url: string;
          p_skill_ids: string[];
          p_visibility: string;
        };
        Returns: string;
      };
      save_service_request: {
        Args: {
          draft_id: string;
          expected_updated_at?: string;
          fields: Json;
          submit_request: boolean;
        };
        Returns: string;
      };
      search_company_directory: {
        Args: {
          category_query?: string;
          city_query?: string;
          company_slug?: string;
          name_query?: string;
          result_page?: number;
        };
        Returns: {
          acceptance_status: string;
          category: string;
          description: string;
          id: string;
          location: string;
          name: string;
          slug: string;
          verified_at: string;
          website_url: string;
        }[];
      };
      search_public_jobs: {
        Args: {
          city_query?: string;
          education_level?: string;
          filter_category_slug?: string;
          filter_contract_type?: string;
          filter_experience_level?: string;
          filter_work_mode?: string;
          location_id?: string;
          minimum_salary?: number;
          published_after?: string;
          region_id?: string;
          result_page?: number;
          result_size?: number;
          search_query?: string;
          sort_mode?: string;
          stages_only?: boolean;
        };
        Returns: {
          category_name: string;
          category_slug: string;
          company_name: string;
          contract_type: string;
          currency: string;
          experience_level: string;
          expires_at: string;
          id: string;
          location_name: string;
          published_at: string;
          salary_max: number;
          salary_min: number;
          salary_period: string;
          slug: string;
          title: string;
          total_count: number;
          work_mode: string;
        }[];
      };
      search_public_service_missions: {
        Args: {
          filter_beginner?: string;
          filter_category?: string;
          filter_city?: string;
          filter_work_mode?: string;
          maximum_budget?: number;
          minimum_budget?: number;
          result_page?: number;
          result_size?: number;
          search_query?: string;
          sort_mode?: string;
        };
        Returns: {
          beginner_accepted: boolean;
          budget_max: number;
          budget_min: number;
          category_name: string;
          category_slug: string;
          deadline: string;
          id: string;
          location_name: string;
          published_at: string;
          summary: string;
          title: string;
          total_count: number;
          work_mode: string;
        }[];
      };
      service_proposal_access: {
        Args: { mission_id: string };
        Returns: {
          profile_id: string;
          proposal_id: string;
          reason: string;
        }[];
      };
      service_request_companies: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          name: string;
        }[];
      };
      set_own_passport_visibility: {
        Args: { p_visibility: string };
        Returns: undefined;
      };
      set_reference_visibility: {
        Args: { p_reference_id: string; p_visibility: string };
        Returns: undefined;
      };
      transition_service_mission: {
        Args: {
          action_reason?: string;
          completion_id?: string;
          mission_action: string;
          mission_assignment_id: string;
          proof_path?: string;
        };
        Returns: undefined;
      };
      transition_service_request: {
        Args: { reason?: string; request_id: string; target_status: string };
        Returns: undefined;
      };
      withdraw_service_proposal: {
        Args: { proposal_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
