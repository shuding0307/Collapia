export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          profile_id: string;
        };
        Update: {
          created_at?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'admins_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      application_answers: {
        Row: {
          application_id: string;
          passes_knockout: boolean;
          question_id: string;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          passes_knockout?: boolean;
          question_id: string;
          value: NonNullable<Json>;
        };
        Update: {
          application_id?: string;
          passes_knockout?: boolean;
          question_id?: string;
          value?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: 'application_answers_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: false;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'application_answers_question_id_fkey';
            columns: ['question_id'];
            isOneToOne: false;
            referencedRelation: 'job_questions';
            referencedColumns: ['id'];
          },
        ];
      };
      application_feedback: {
        Row: {
          application_id: string;
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          read_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          author_id: string;
          body: string;
          created_at?: string;
          id?: string;
          read_at?: string | null;
        };
        Update: {
          application_id?: string;
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          read_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'application_feedback_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: false;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'application_feedback_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      application_notes: {
        Row: {
          application_id: string;
          author_id: string;
          body: string;
          created_at: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          author_id: string;
          body: string;
          created_at?: string;
          id?: string;
        };
        Update: {
          application_id?: string;
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'application_notes_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: false;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'application_notes_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      application_portfolio_items: {
        Row: {
          application_id: string;
          platform_snapshot: Database['public']['Enums']['platform'] | null;
          portfolio_item_id: string | null;
          sort_order: number;
          title_snapshot: string | null;
          url_snapshot: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          platform_snapshot?: Database['public']['Enums']['platform'] | null;
          portfolio_item_id?: string | null;
          sort_order: number;
          title_snapshot?: string | null;
          url_snapshot: string;
        };
        Update: {
          application_id?: string;
          platform_snapshot?: Database['public']['Enums']['platform'] | null;
          portfolio_item_id?: string | null;
          sort_order?: number;
          title_snapshot?: string | null;
          url_snapshot?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'application_portfolio_items_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: false;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'application_portfolio_items_portfolio_item_id_fkey';
            columns: ['portfolio_item_id'];
            isOneToOne: false;
            referencedRelation: 'portfolio_items';
            referencedColumns: ['id'];
          },
        ];
      };
      application_samples: {
        Row: {
          application_id: string;
          created_at: string;
          delete_after: string | null;
          id: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          created_at?: string;
          delete_after?: string | null;
          id?: string;
          url: string;
        };
        Update: {
          application_id?: string;
          created_at?: string;
          delete_after?: string | null;
          id?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'application_samples_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: false;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
        ];
      };
      application_status_history: {
        Row: {
          application_id: string;
          changed_by: string | null;
          created_at: string;
          from_status: Database['public']['Enums']['application_status'] | null;
          id: string;
          to_status: Database['public']['Enums']['application_status'];
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          changed_by?: string | null;
          created_at?: string;
          from_status?: Database['public']['Enums']['application_status'] | null;
          id?: string;
          to_status: Database['public']['Enums']['application_status'];
        };
        Update: {
          application_id?: string;
          changed_by?: string | null;
          created_at?: string;
          from_status?: Database['public']['Enums']['application_status'] | null;
          id?: string;
          to_status?: Database['public']['Enums']['application_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'application_status_history_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: false;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'application_status_history_changed_by_fkey';
            columns: ['changed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      applications: {
        Row: {
          cover_note: string | null;
          created_at: string;
          creator_id: string;
          id: string;
          job_id: string;
          meets_requirements: boolean;
          offer_id: string | null;
          rejection_reason: string | null;
          rejection_reason_code: Database['public']['Enums']['rejection_reason_code'] | null;
          status: Database['public']['Enums']['application_status'];
          status_changed_at: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cover_note?: string | null;
          created_at?: string;
          creator_id: string;
          id?: string;
          job_id: string;
          meets_requirements?: boolean;
          offer_id?: string | null;
          rejection_reason?: string | null;
          rejection_reason_code?: Database['public']['Enums']['rejection_reason_code'] | null;
          status?: Database['public']['Enums']['application_status'];
          status_changed_at?: string;
          updated_at?: string;
        };
        Update: {
          cover_note?: string | null;
          created_at?: string;
          creator_id?: string;
          id?: string;
          job_id?: string;
          meets_requirements?: boolean;
          offer_id?: string | null;
          rejection_reason?: string | null;
          rejection_reason_code?: Database['public']['Enums']['rejection_reason_code'] | null;
          status?: Database['public']['Enums']['application_status'];
          status_changed_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'applications_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'creator_profiles';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'applications_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: false;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'applications_offer_id_fkey';
            columns: ['offer_id'];
            isOneToOne: false;
            referencedRelation: 'offers';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          detail: NonNullable<Json>;
          id: string;
          ip: unknown;
          target_id: string | null;
          target_type: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          detail?: NonNullable<Json>;
          id?: string;
          ip?: unknown;
          target_id?: string | null;
          target_type: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          detail?: NonNullable<Json>;
          id?: string;
          ip?: unknown;
          target_id?: string | null;
          target_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_logs_actor_id_fkey';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      brand_identities: {
        Row: {
          address: string | null;
          created_at: string;
          kind: Database['public']['Enums']['brand_identity_kind'];
          name: string;
          org_id: string;
          phone: string;
          registration_number: string | null;
          representative: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          created_at?: string;
          kind: Database['public']['Enums']['brand_identity_kind'];
          name: string;
          org_id: string;
          phone: string;
          registration_number?: string | null;
          representative?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          address?: string | null;
          created_at?: string;
          kind?: Database['public']['Enums']['brand_identity_kind'];
          name?: string;
          org_id?: string;
          phone?: string;
          registration_number?: string | null;
          representative?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'brand_identities_org_id_fkey';
            columns: ['org_id'];
            isOneToOne: true;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'brand_identities_updated_by_fkey';
            columns: ['updated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      brand_pre_registrations: {
        Row: {
          company_name: string;
          consent_version: string;
          contact_name: string;
          created_at: string;
          creator_types: string[];
          creator_types_other: string | null;
          email: string;
          expected_creators: string;
          id: string;
          locale: string | null;
          marketing_consented_at: string | null;
          marketing_opt_in: boolean;
          monthly_campaigns: string;
          privacy_consented_at: string;
          recruiting_methods: string[];
          recruiting_methods_other: string | null;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          company_name: string;
          consent_version: string;
          contact_name: string;
          created_at?: string;
          creator_types: string[];
          creator_types_other?: string | null;
          email: string;
          expected_creators: string;
          id?: string;
          locale?: string | null;
          marketing_consented_at?: string | null;
          marketing_opt_in?: boolean;
          monthly_campaigns: string;
          privacy_consented_at?: string;
          recruiting_methods: string[];
          recruiting_methods_other?: string | null;
          website?: string | null;
        };
        Update: {
          company_name?: string;
          consent_version?: string;
          contact_name?: string;
          created_at?: string;
          creator_types?: string[];
          creator_types_other?: string | null;
          email?: string;
          expected_creators?: string;
          id?: string;
          locale?: string | null;
          marketing_consented_at?: string | null;
          marketing_opt_in?: boolean;
          monthly_campaigns?: string;
          privacy_consented_at?: string;
          recruiting_methods?: string[];
          recruiting_methods_other?: string | null;
          website?: string | null;
        };
        Relationships: [];
      };
      collaboration_agreements: {
        Row: {
          base_id: string | null;
          brand_identity: NonNullable<Json>;
          clauses_version: string;
          collaboration_id: string;
          created_at: string;
          expires_at: string;
          id: string;
          note: string | null;
          proposed_by: string | null;
          proposed_side: Database['public']['Enums']['agreement_side'];
          responded_at: string | null;
          responded_by: string | null;
          status: Database['public']['Enums']['agreement_status'];
          terms: NonNullable<Json>;
          version: number | null;
        };
        ComputedFields: never;
        Insert: {
          base_id?: string | null;
          brand_identity: NonNullable<Json>;
          clauses_version: string;
          collaboration_id: string;
          created_at?: string;
          expires_at: string;
          id?: string;
          note?: string | null;
          proposed_by?: string | null;
          proposed_side: Database['public']['Enums']['agreement_side'];
          responded_at?: string | null;
          responded_by?: string | null;
          status?: Database['public']['Enums']['agreement_status'];
          terms: NonNullable<Json>;
          version?: number | null;
        };
        Update: {
          base_id?: string | null;
          brand_identity?: NonNullable<Json>;
          clauses_version?: string;
          collaboration_id?: string;
          created_at?: string;
          expires_at?: string;
          id?: string;
          note?: string | null;
          proposed_by?: string | null;
          proposed_side?: Database['public']['Enums']['agreement_side'];
          responded_at?: string | null;
          responded_by?: string | null;
          status?: Database['public']['Enums']['agreement_status'];
          terms?: NonNullable<Json>;
          version?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'collaboration_agreements_base_id_fkey';
            columns: ['base_id'];
            isOneToOne: false;
            referencedRelation: 'collaboration_agreements';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collaboration_agreements_collaboration_id_fkey';
            columns: ['collaboration_id'];
            isOneToOne: false;
            referencedRelation: 'collaborations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collaboration_agreements_proposed_by_fkey';
            columns: ['proposed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collaboration_agreements_responded_by_fkey';
            columns: ['responded_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      collaboration_steps: {
        Row: {
          account_url: string | null;
          collaboration_id: string;
          description: string | null;
          id: string;
          kind: Database['public']['Enums']['collaboration_step_kind'];
          note: string | null;
          photo_paths: string[];
          platform: Database['public']['Enums']['platform'] | null;
          require_account_link: boolean;
          require_note: boolean;
          require_photo: boolean;
          review_note: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          sort_order: number;
          status: Database['public']['Enums']['collaboration_step_status'];
          submitted_at: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          account_url?: string | null;
          collaboration_id: string;
          description?: string | null;
          id?: string;
          kind: Database['public']['Enums']['collaboration_step_kind'];
          note?: string | null;
          photo_paths?: string[];
          platform?: Database['public']['Enums']['platform'] | null;
          require_account_link?: boolean;
          require_note?: boolean;
          require_photo?: boolean;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          sort_order?: number;
          status?: Database['public']['Enums']['collaboration_step_status'];
          submitted_at?: string | null;
          title: string;
        };
        Update: {
          account_url?: string | null;
          collaboration_id?: string;
          description?: string | null;
          id?: string;
          kind?: Database['public']['Enums']['collaboration_step_kind'];
          note?: string | null;
          photo_paths?: string[];
          platform?: Database['public']['Enums']['platform'] | null;
          require_account_link?: boolean;
          require_note?: boolean;
          require_photo?: boolean;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          sort_order?: number;
          status?: Database['public']['Enums']['collaboration_step_status'];
          submitted_at?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'collaboration_steps_collaboration_id_fkey';
            columns: ['collaboration_id'];
            isOneToOne: false;
            referencedRelation: 'collaborations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collaboration_steps_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      collaborations: {
        Row: {
          activated_at: string | null;
          activated_by: string | null;
          application_id: string;
          created_at: string;
          creator_id: string;
          end_reason: Database['public']['Enums']['collaboration_end_reason'] | null;
          ended_at: string | null;
          ended_by: string | null;
          id: string;
          job_id: string;
          kind: Database['public']['Enums']['collaboration_kind'];
          org_id: string;
          photos_delete_after: string | null;
          stage: Database['public']['Enums']['collaboration_stage'];
        };
        ComputedFields: never;
        Insert: {
          activated_at?: string | null;
          activated_by?: string | null;
          application_id: string;
          created_at?: string;
          creator_id: string;
          end_reason?: Database['public']['Enums']['collaboration_end_reason'] | null;
          ended_at?: string | null;
          ended_by?: string | null;
          id?: string;
          job_id: string;
          kind: Database['public']['Enums']['collaboration_kind'];
          org_id: string;
          photos_delete_after?: string | null;
          stage: Database['public']['Enums']['collaboration_stage'];
        };
        Update: {
          activated_at?: string | null;
          activated_by?: string | null;
          application_id?: string;
          created_at?: string;
          creator_id?: string;
          end_reason?: Database['public']['Enums']['collaboration_end_reason'] | null;
          ended_at?: string | null;
          ended_by?: string | null;
          id?: string;
          job_id?: string;
          kind?: Database['public']['Enums']['collaboration_kind'];
          org_id?: string;
          photos_delete_after?: string | null;
          stage?: Database['public']['Enums']['collaboration_stage'];
        };
        Relationships: [
          {
            foreignKeyName: 'collaborations_activated_by_fkey';
            columns: ['activated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collaborations_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: true;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collaborations_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'creator_profiles';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'collaborations_ended_by_fkey';
            columns: ['ended_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collaborations_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: false;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collaborations_org_id_fkey';
            columns: ['org_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      consent_records: {
        Row: {
          consent_type: Database['public']['Enums']['consent_type'];
          created_at: string;
          document_version: string | null;
          granted: boolean;
          id: string;
          ip: unknown;
          source: Database['public']['Enums']['consent_source'];
          user_agent: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          consent_type: Database['public']['Enums']['consent_type'];
          created_at?: string;
          document_version?: string | null;
          granted: boolean;
          id?: string;
          ip?: unknown;
          source: Database['public']['Enums']['consent_source'];
          user_agent?: string | null;
          user_id: string;
        };
        Update: {
          consent_type?: Database['public']['Enums']['consent_type'];
          created_at?: string;
          document_version?: string | null;
          granted?: boolean;
          id?: string;
          ip?: unknown;
          source?: Database['public']['Enums']['consent_source'];
          user_agent?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'consent_records_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      contact_reveal_logs: {
        Row: {
          admin_id: string;
          created_at: string;
          id: string;
          ip: unknown;
          reason: string;
          target_profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          admin_id: string;
          created_at?: string;
          id?: string;
          ip?: unknown;
          reason: string;
          target_profile_id: string;
        };
        Update: {
          admin_id?: string;
          created_at?: string;
          id?: string;
          ip?: unknown;
          reason?: string;
          target_profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'contact_reveal_logs_admin_id_fkey';
            columns: ['admin_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'contact_reveal_logs_target_profile_id_fkey';
            columns: ['target_profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      conversation_reads: {
        Row: {
          conversation_id: string;
          last_push_at: string | null;
          last_read_at: string;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          last_push_at?: string | null;
          last_read_at?: string;
          profile_id: string;
        };
        Update: {
          conversation_id?: string;
          last_push_at?: string | null;
          last_read_at?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'conversation_reads_conversation_id_fkey';
            columns: ['conversation_id'];
            isOneToOne: false;
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conversation_reads_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      conversations: {
        Row: {
          blocked_at: string | null;
          blocked_by: Database['public']['Enums']['block_side'] | null;
          blocked_by_profile_id: string | null;
          created_at: string;
          creator_id: string;
          expires_at: string | null;
          id: string;
          last_message_at: string | null;
          org_id: string;
          origin: Database['public']['Enums']['conversation_origin'];
          requested_at: string | null;
          requested_by: string | null;
          status: Database['public']['Enums']['conversation_status'];
        };
        ComputedFields: never;
        Insert: {
          blocked_at?: string | null;
          blocked_by?: Database['public']['Enums']['block_side'] | null;
          blocked_by_profile_id?: string | null;
          created_at?: string;
          creator_id: string;
          expires_at?: string | null;
          id?: string;
          last_message_at?: string | null;
          org_id: string;
          origin: Database['public']['Enums']['conversation_origin'];
          requested_at?: string | null;
          requested_by?: string | null;
          status: Database['public']['Enums']['conversation_status'];
        };
        Update: {
          blocked_at?: string | null;
          blocked_by?: Database['public']['Enums']['block_side'] | null;
          blocked_by_profile_id?: string | null;
          created_at?: string;
          creator_id?: string;
          expires_at?: string | null;
          id?: string;
          last_message_at?: string | null;
          org_id?: string;
          origin?: Database['public']['Enums']['conversation_origin'];
          requested_at?: string | null;
          requested_by?: string | null;
          status?: Database['public']['Enums']['conversation_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'conversations_blocked_by_profile_id_fkey';
            columns: ['blocked_by_profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conversations_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'creator_profiles';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'conversations_org_id_fkey';
            columns: ['org_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conversations_requested_by_fkey';
            columns: ['requested_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      creator_experiences: {
        Row: {
          company_name: string;
          created_at: string;
          creator_id: string;
          description: string | null;
          end_month: string | null;
          id: string;
          is_current: boolean;
          project_name: string | null;
          sort_order: number;
          start_month: string;
        };
        ComputedFields: never;
        Insert: {
          company_name: string;
          created_at?: string;
          creator_id: string;
          description?: string | null;
          end_month?: string | null;
          id?: string;
          is_current?: boolean;
          project_name?: string | null;
          sort_order?: number;
          start_month: string;
        };
        Update: {
          company_name?: string;
          created_at?: string;
          creator_id?: string;
          description?: string | null;
          end_month?: string | null;
          id?: string;
          is_current?: boolean;
          project_name?: string | null;
          sort_order?: number;
          start_month?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'creator_experiences_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'creator_profiles';
            referencedColumns: ['profile_id'];
          },
        ];
      };
      creator_pre_registrations: {
        Row: {
          consent_version: string;
          created_at: string;
          email: string;
          face_on_camera: string | null;
          id: string;
          locale: string | null;
          marketing_consented_at: string | null;
          marketing_opt_in: boolean;
          name: string;
          platforms: string[];
          privacy_consented_at: string;
          ugc_experience: string;
        };
        ComputedFields: never;
        Insert: {
          consent_version: string;
          created_at?: string;
          email: string;
          face_on_camera?: string | null;
          id?: string;
          locale?: string | null;
          marketing_consented_at?: string | null;
          marketing_opt_in?: boolean;
          name: string;
          platforms: string[];
          privacy_consented_at?: string;
          ugc_experience: string;
        };
        Update: {
          consent_version?: string;
          created_at?: string;
          email?: string;
          face_on_camera?: string | null;
          id?: string;
          locale?: string | null;
          marketing_consented_at?: string | null;
          marketing_opt_in?: boolean;
          name?: string;
          platforms?: string[];
          privacy_consented_at?: string;
          ugc_experience?: string;
        };
        Relationships: [];
      };
      creator_profile_views: {
        Row: {
          creator_id: string;
          first_viewed_at: string;
          viewed_on: string;
          viewer_id: string;
        };
        ComputedFields: never;
        Insert: {
          creator_id: string;
          first_viewed_at?: string;
          viewed_on?: string;
          viewer_id: string;
        };
        Update: {
          creator_id?: string;
          first_viewed_at?: string;
          viewed_on?: string;
          viewer_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'creator_profile_views_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'creator_profiles';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'creator_profile_views_viewer_id_fkey';
            columns: ['viewer_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      creator_profiles: {
        Row: {
          bio: string | null;
          categories: string[];
          created_at: string;
          currency: Database['public']['Enums']['currency_code'] | null;
          face_visibility: Database['public']['Enums']['face_visibility'];
          handle: string;
          handle_changed_at: string | null;
          headline: string | null;
          is_public: boolean;
          platforms: Database['public']['Enums']['platform'][];
          profile_id: string;
          rate_amount: number | null;
          search_indexable: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          bio?: string | null;
          categories?: string[];
          created_at?: string;
          currency?: Database['public']['Enums']['currency_code'] | null;
          face_visibility?: Database['public']['Enums']['face_visibility'];
          handle: string;
          handle_changed_at?: string | null;
          headline?: string | null;
          is_public?: boolean;
          platforms?: Database['public']['Enums']['platform'][];
          profile_id: string;
          rate_amount?: number | null;
          search_indexable?: boolean;
          updated_at?: string;
        };
        Update: {
          bio?: string | null;
          categories?: string[];
          created_at?: string;
          currency?: Database['public']['Enums']['currency_code'] | null;
          face_visibility?: Database['public']['Enums']['face_visibility'];
          handle?: string;
          handle_changed_at?: string | null;
          headline?: string | null;
          is_public?: boolean;
          platforms?: Database['public']['Enums']['platform'][];
          profile_id?: string;
          rate_amount?: number | null;
          search_indexable?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'creator_profiles_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      creator_search_log: {
        Row: {
          created_at: string;
          id: number;
          viewer_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          viewer_id: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          viewer_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'creator_search_log_viewer_id_fkey';
            columns: ['viewer_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      currency_rates: {
        Row: {
          currency: Database['public']['Enums']['currency_code'];
          updated_at: string;
          usd_cents_per_minor_unit: number;
        };
        ComputedFields: never;
        Insert: {
          currency: Database['public']['Enums']['currency_code'];
          updated_at?: string;
          usd_cents_per_minor_unit: number;
        };
        Update: {
          currency?: Database['public']['Enums']['currency_code'];
          updated_at?: string;
          usd_cents_per_minor_unit?: number;
        };
        Relationships: [];
      };
      experience_social_accounts: {
        Row: {
          experience_id: string;
          social_account_id: string;
        };
        ComputedFields: never;
        Insert: {
          experience_id: string;
          social_account_id: string;
        };
        Update: {
          experience_id?: string;
          social_account_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'experience_social_accounts_experience_id_fkey';
            columns: ['experience_id'];
            isOneToOne: false;
            referencedRelation: 'creator_experiences';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'experience_social_accounts_social_account_id_fkey';
            columns: ['social_account_id'];
            isOneToOne: false;
            referencedRelation: 'social_accounts';
            referencedColumns: ['id'];
          },
        ];
      };
      job_moderation: {
        Row: {
          decided_at: string | null;
          decided_by: string | null;
          edit_requested: boolean;
          job_id: string;
          message: string | null;
          review_cleared_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          decided_at?: string | null;
          decided_by?: string | null;
          edit_requested?: boolean;
          job_id: string;
          message?: string | null;
          review_cleared_at?: string | null;
        };
        Update: {
          decided_at?: string | null;
          decided_by?: string | null;
          edit_requested?: boolean;
          job_id?: string;
          message?: string | null;
          review_cleared_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'job_moderation_decided_by_fkey';
            columns: ['decided_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'job_moderation_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: true;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
        ];
      };
      job_questions: {
        Row: {
          created_at: string;
          help_text: string | null;
          id: string;
          job_id: string;
          kind: Database['public']['Enums']['question_kind'];
          knockout: Json | null;
          label: string;
          options: Json | null;
          preset_key: string | null;
          required: boolean;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          help_text?: string | null;
          id?: string;
          job_id: string;
          kind: Database['public']['Enums']['question_kind'];
          knockout?: Json | null;
          label: string;
          options?: Json | null;
          preset_key?: string | null;
          required?: boolean;
          sort_order?: number;
        };
        Update: {
          created_at?: string;
          help_text?: string | null;
          id?: string;
          job_id?: string;
          kind?: Database['public']['Enums']['question_kind'];
          knockout?: Json | null;
          label?: string;
          options?: Json | null;
          preset_key?: string | null;
          required?: boolean;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'job_questions_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: false;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
        ];
      };
      job_views: {
        Row: {
          job_id: string;
          viewed_on: string;
          viewer_id: string;
        };
        ComputedFields: never;
        Insert: {
          job_id: string;
          viewed_on: string;
          viewer_id: string;
        };
        Update: {
          job_id?: string;
          viewed_on?: string;
          viewer_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'job_views_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: false;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'job_views_viewer_id_fkey';
            columns: ['viewer_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      job_warmup_steps: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          job_id: string;
          platform: Database['public']['Enums']['platform'] | null;
          require_account_link: boolean;
          require_note: boolean;
          require_photo: boolean;
          sort_order: number;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          job_id: string;
          platform?: Database['public']['Enums']['platform'] | null;
          require_account_link?: boolean;
          require_note?: boolean;
          require_photo?: boolean;
          sort_order?: number;
          title: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          job_id?: string;
          platform?: Database['public']['Enums']['platform'] | null;
          require_account_link?: boolean;
          require_note?: boolean;
          require_photo?: boolean;
          sort_order?: number;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'job_warmup_steps_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: false;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
        ];
      };
      jobs: {
        Row: {
          applicant_count: number;
          attachment_names: string[];
          attachment_paths: string[];
          auto_reject_on_knockout: boolean;
          brief: string | null;
          brief_en: string | null;
          brief_ko: string | null;
          closed_at: string | null;
          content_lang: Database['public']['Enums']['locale_code'] | null;
          countries: string[];
          created_at: string;
          currency: Database['public']['Enums']['currency_code'] | null;
          deadline: string | null;
          en_source: string | null;
          en_updated_at: string | null;
          face_requirement: Database['public']['Enums']['face_requirement'] | null;
          headcount: number | null;
          hidden_at: string | null;
          id: string;
          is_rolling: boolean;
          job_type: Database['public']['Enums']['job_type'] | null;
          ko_source: string | null;
          ko_updated_at: string | null;
          languages: string[];
          org_id: string;
          other_platforms: string[];
          pay_amount: number | null;
          pay_type: Database['public']['Enums']['pay_type'] | null;
          pay_usd_equiv: number | null;
          platforms: Database['public']['Enums']['platform'][];
          posted_by: string;
          product_shipping: boolean;
          published_at: string | null;
          reference_video_urls: string[];
          sample_required: boolean | null;
          selected_count: number;
          status: Database['public']['Enums']['job_status'];
          title: string | null;
          title_en: string | null;
          title_ko: string | null;
          updated_at: string;
          usage_rights: Database['public']['Enums']['usage_rights'] | null;
          usage_rights_detail: Json | null;
          video_count: number | null;
          video_count_text: string | null;
          video_length_sec: number | null;
        };
        ComputedFields: never;
        Insert: {
          applicant_count?: number;
          attachment_names?: string[];
          attachment_paths?: string[];
          auto_reject_on_knockout?: boolean;
          brief?: string | null;
          brief_en?: string | null;
          brief_ko?: string | null;
          closed_at?: string | null;
          content_lang?: Database['public']['Enums']['locale_code'] | null;
          countries?: string[];
          created_at?: string;
          currency?: Database['public']['Enums']['currency_code'] | null;
          deadline?: string | null;
          en_source?: string | null;
          en_updated_at?: string | null;
          face_requirement?: Database['public']['Enums']['face_requirement'] | null;
          headcount?: number | null;
          hidden_at?: string | null;
          id?: string;
          is_rolling?: boolean;
          job_type?: Database['public']['Enums']['job_type'] | null;
          ko_source?: string | null;
          ko_updated_at?: string | null;
          languages?: string[];
          org_id: string;
          other_platforms?: string[];
          pay_amount?: number | null;
          pay_type?: Database['public']['Enums']['pay_type'] | null;
          pay_usd_equiv?: number | null;
          platforms?: Database['public']['Enums']['platform'][];
          posted_by: string;
          product_shipping?: boolean;
          published_at?: string | null;
          reference_video_urls?: string[];
          sample_required?: boolean | null;
          selected_count?: number;
          status?: Database['public']['Enums']['job_status'];
          title?: string | null;
          title_en?: string | null;
          title_ko?: string | null;
          updated_at?: string;
          usage_rights?: Database['public']['Enums']['usage_rights'] | null;
          usage_rights_detail?: Json | null;
          video_count?: number | null;
          video_count_text?: string | null;
          video_length_sec?: number | null;
        };
        Update: {
          applicant_count?: number;
          attachment_names?: string[];
          attachment_paths?: string[];
          auto_reject_on_knockout?: boolean;
          brief?: string | null;
          brief_en?: string | null;
          brief_ko?: string | null;
          closed_at?: string | null;
          content_lang?: Database['public']['Enums']['locale_code'] | null;
          countries?: string[];
          created_at?: string;
          currency?: Database['public']['Enums']['currency_code'] | null;
          deadline?: string | null;
          en_source?: string | null;
          en_updated_at?: string | null;
          face_requirement?: Database['public']['Enums']['face_requirement'] | null;
          headcount?: number | null;
          hidden_at?: string | null;
          id?: string;
          is_rolling?: boolean;
          job_type?: Database['public']['Enums']['job_type'] | null;
          ko_source?: string | null;
          ko_updated_at?: string | null;
          languages?: string[];
          org_id?: string;
          other_platforms?: string[];
          pay_amount?: number | null;
          pay_type?: Database['public']['Enums']['pay_type'] | null;
          pay_usd_equiv?: number | null;
          platforms?: Database['public']['Enums']['platform'][];
          posted_by?: string;
          product_shipping?: boolean;
          published_at?: string | null;
          reference_video_urls?: string[];
          sample_required?: boolean | null;
          selected_count?: number;
          status?: Database['public']['Enums']['job_status'];
          title?: string | null;
          title_en?: string | null;
          title_ko?: string | null;
          updated_at?: string;
          usage_rights?: Database['public']['Enums']['usage_rights'] | null;
          usage_rights_detail?: Json | null;
          video_count?: number | null;
          video_count_text?: string | null;
          video_length_sec?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'jobs_org_id_fkey';
            columns: ['org_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'jobs_posted_by_fkey';
            columns: ['posted_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      legal_documents: {
        Row: {
          content_url: string;
          effective_at: string;
          id: string;
          kind: Database['public']['Enums']['legal_document_kind'];
          version: string;
        };
        ComputedFields: never;
        Insert: {
          content_url: string;
          effective_at: string;
          id?: string;
          kind: Database['public']['Enums']['legal_document_kind'];
          version: string;
        };
        Update: {
          content_url?: string;
          effective_at?: string;
          id?: string;
          kind?: Database['public']['Enums']['legal_document_kind'];
          version?: string;
        };
        Relationships: [];
      };
      manager_profiles: {
        Row: {
          agency_name: string | null;
          countries: string[];
          created_at: string;
          manager_type: Database['public']['Enums']['manager_type'];
          profile_id: string;
          specialties: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          agency_name?: string | null;
          countries?: string[];
          created_at?: string;
          manager_type?: Database['public']['Enums']['manager_type'];
          profile_id: string;
          specialties?: string[];
          updated_at?: string;
        };
        Update: {
          agency_name?: string | null;
          countries?: string[];
          created_at?: string;
          manager_type?: Database['public']['Enums']['manager_type'];
          profile_id?: string;
          specialties?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'manager_profiles_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      messages: {
        Row: {
          application_id: string | null;
          attachments: NonNullable<Json>;
          body: string | null;
          conversation_id: string;
          created_at: string;
          id: string;
          job_id: string | null;
          kind: Database['public']['Enums']['message_kind'];
          lang: Database['public']['Enums']['locale_code'] | null;
          meta: NonNullable<Json>;
          sender_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          application_id?: string | null;
          attachments?: NonNullable<Json>;
          body?: string | null;
          conversation_id: string;
          created_at?: string;
          id?: string;
          job_id?: string | null;
          kind?: Database['public']['Enums']['message_kind'];
          lang?: Database['public']['Enums']['locale_code'] | null;
          meta?: NonNullable<Json>;
          sender_id?: string | null;
        };
        Update: {
          application_id?: string | null;
          attachments?: NonNullable<Json>;
          body?: string | null;
          conversation_id?: string;
          created_at?: string;
          id?: string;
          job_id?: string | null;
          kind?: Database['public']['Enums']['message_kind'];
          lang?: Database['public']['Enums']['locale_code'] | null;
          meta?: NonNullable<Json>;
          sender_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'messages_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: false;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'messages_conversation_id_fkey';
            columns: ['conversation_id'];
            isOneToOne: false;
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'messages_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: false;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'messages_sender_id_fkey';
            columns: ['sender_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notification_deliveries: {
        Row: {
          channel: Database['public']['Enums']['delivery_channel'];
          error: string | null;
          id: string;
          outbox_id: string;
          provider_message_id: string | null;
          sent_at: string | null;
          status: Database['public']['Enums']['outbox_status'];
        };
        ComputedFields: never;
        Insert: {
          channel: Database['public']['Enums']['delivery_channel'];
          error?: string | null;
          id?: string;
          outbox_id: string;
          provider_message_id?: string | null;
          sent_at?: string | null;
          status: Database['public']['Enums']['outbox_status'];
        };
        Update: {
          channel?: Database['public']['Enums']['delivery_channel'];
          error?: string | null;
          id?: string;
          outbox_id?: string;
          provider_message_id?: string | null;
          sent_at?: string | null;
          status?: Database['public']['Enums']['outbox_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'notification_deliveries_outbox_id_fkey';
            columns: ['outbox_id'];
            isOneToOne: false;
            referencedRelation: 'notification_outbox';
            referencedColumns: ['id'];
          },
        ];
      };
      notification_outbox: {
        Row: {
          attempts: number;
          category: Database['public']['Enums']['notification_category'];
          created_at: string;
          id: string;
          next_attempt_at: string;
          notification_id: string | null;
          payload: NonNullable<Json>;
          status: Database['public']['Enums']['outbox_status'];
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          category: Database['public']['Enums']['notification_category'];
          created_at?: string;
          id?: string;
          next_attempt_at?: string;
          notification_id?: string | null;
          payload?: NonNullable<Json>;
          status?: Database['public']['Enums']['outbox_status'];
          type: string;
          user_id: string;
        };
        Update: {
          attempts?: number;
          category?: Database['public']['Enums']['notification_category'];
          created_at?: string;
          id?: string;
          next_attempt_at?: string;
          notification_id?: string | null;
          payload?: NonNullable<Json>;
          status?: Database['public']['Enums']['outbox_status'];
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notification_outbox_notification_id_fkey';
            columns: ['notification_id'];
            isOneToOne: false;
            referencedRelation: 'notifications';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notification_outbox_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notification_preferences: {
        Row: {
          digest: boolean;
          email: boolean;
          group: Database['public']['Enums']['notification_group'];
          in_app: boolean;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          digest?: boolean;
          email?: boolean;
          group: Database['public']['Enums']['notification_group'];
          in_app?: boolean;
          user_id: string;
        };
        Update: {
          digest?: boolean;
          email?: boolean;
          group?: Database['public']['Enums']['notification_group'];
          in_app?: boolean;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notification_preferences_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          body: string | null;
          category: Database['public']['Enums']['notification_category'];
          created_at: string;
          id: string;
          link: string | null;
          payload: NonNullable<Json>;
          read_at: string | null;
          title: string | null;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          category?: Database['public']['Enums']['notification_category'];
          created_at?: string;
          id?: string;
          link?: string | null;
          payload?: NonNullable<Json>;
          read_at?: string | null;
          title?: string | null;
          type: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          category?: Database['public']['Enums']['notification_category'];
          created_at?: string;
          id?: string;
          link?: string | null;
          payload?: NonNullable<Json>;
          read_at?: string | null;
          title?: string | null;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      offers: {
        Row: {
          conversation_id: string | null;
          created_at: string;
          creator_id: string;
          id: string;
          job_id: string;
          message: string | null;
          responded_at: string | null;
          sent_by: string;
          status: Database['public']['Enums']['offer_status'];
        };
        ComputedFields: never;
        Insert: {
          conversation_id?: string | null;
          created_at?: string;
          creator_id: string;
          id?: string;
          job_id: string;
          message?: string | null;
          responded_at?: string | null;
          sent_by: string;
          status?: Database['public']['Enums']['offer_status'];
        };
        Update: {
          conversation_id?: string | null;
          created_at?: string;
          creator_id?: string;
          id?: string;
          job_id?: string;
          message?: string | null;
          responded_at?: string | null;
          sent_by?: string;
          status?: Database['public']['Enums']['offer_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'offers_conversation_id_fkey';
            columns: ['conversation_id'];
            isOneToOne: false;
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'offers_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'creator_profiles';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'offers_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: false;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'offers_sent_by_fkey';
            columns: ['sent_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      org_invites: {
        Row: {
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
          invited_by: string;
          org_id: string;
          profile_id: string | null;
          role_title: Database['public']['Enums']['member_role_title'];
          status: Database['public']['Enums']['invite_status'];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          expires_at?: string;
          id?: string;
          invited_by: string;
          org_id: string;
          profile_id?: string | null;
          role_title?: Database['public']['Enums']['member_role_title'];
          status?: Database['public']['Enums']['invite_status'];
        };
        Update: {
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          invited_by?: string;
          org_id?: string;
          profile_id?: string | null;
          role_title?: Database['public']['Enums']['member_role_title'];
          status?: Database['public']['Enums']['invite_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'org_invites_invited_by_fkey';
            columns: ['invited_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'org_invites_org_id_fkey';
            columns: ['org_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'org_invites_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      org_members: {
        Row: {
          accepted_at: string | null;
          created_at: string;
          description: string | null;
          invited_by: string | null;
          org_id: string;
          profile_id: string;
          role: Database['public']['Enums']['org_role'];
          role_title: Database['public']['Enums']['member_role_title'];
          status: Database['public']['Enums']['member_status'];
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          created_at?: string;
          description?: string | null;
          invited_by?: string | null;
          org_id: string;
          profile_id: string;
          role?: Database['public']['Enums']['org_role'];
          role_title?: Database['public']['Enums']['member_role_title'];
          status: Database['public']['Enums']['member_status'];
        };
        Update: {
          accepted_at?: string | null;
          created_at?: string;
          description?: string | null;
          invited_by?: string | null;
          org_id?: string;
          profile_id?: string;
          role?: Database['public']['Enums']['org_role'];
          role_title?: Database['public']['Enums']['member_role_title'];
          status?: Database['public']['Enums']['member_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'org_members_invited_by_fkey';
            columns: ['invited_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'org_members_org_id_fkey';
            columns: ['org_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'org_members_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      organizations: {
        Row: {
          authority_ack_at: string | null;
          country: string | null;
          country_text: string | null;
          cover_path: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          industry: string | null;
          latest_job_at: string | null;
          logo_path: string | null;
          name: string;
          name_normalized: string | null;
          open_job_count: number;
          slug: string;
          updated_at: string;
          verification_status: Database['public']['Enums']['verification_status'];
          verified_at: string | null;
          verified_domain: string | null;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          authority_ack_at?: string | null;
          country?: string | null;
          country_text?: string | null;
          cover_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          industry?: string | null;
          latest_job_at?: string | null;
          logo_path?: string | null;
          name: string;
          name_normalized?: never;
          open_job_count?: number;
          slug: string;
          updated_at?: string;
          verification_status?: Database['public']['Enums']['verification_status'];
          verified_at?: string | null;
          verified_domain?: string | null;
          website?: string | null;
        };
        Update: {
          authority_ack_at?: string | null;
          country?: string | null;
          country_text?: string | null;
          cover_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          industry?: string | null;
          latest_job_at?: string | null;
          logo_path?: string | null;
          name?: string;
          name_normalized?: never;
          open_job_count?: number;
          slug?: string;
          updated_at?: string;
          verification_status?: Database['public']['Enums']['verification_status'];
          verified_at?: string | null;
          verified_domain?: string | null;
          website?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'organizations_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      portfolio_items: {
        Row: {
          created_at: string;
          creator_id: string;
          duration_sec: number | null;
          external_url: string | null;
          id: string;
          kind: Database['public']['Enums']['portfolio_kind'];
          platform: Database['public']['Enums']['platform'] | null;
          sort_order: number;
          thumbnail_path: string | null;
          title: string | null;
          video_path: string | null;
          visibility: Database['public']['Enums']['portfolio_visibility'];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          creator_id: string;
          duration_sec?: number | null;
          external_url?: string | null;
          id?: string;
          kind?: Database['public']['Enums']['portfolio_kind'];
          platform?: Database['public']['Enums']['platform'] | null;
          sort_order?: number;
          thumbnail_path?: string | null;
          title?: string | null;
          video_path?: string | null;
          visibility?: Database['public']['Enums']['portfolio_visibility'];
        };
        Update: {
          created_at?: string;
          creator_id?: string;
          duration_sec?: number | null;
          external_url?: string | null;
          id?: string;
          kind?: Database['public']['Enums']['portfolio_kind'];
          platform?: Database['public']['Enums']['platform'] | null;
          sort_order?: number;
          thumbnail_path?: string | null;
          title?: string | null;
          video_path?: string | null;
          visibility?: Database['public']['Enums']['portfolio_visibility'];
        };
        Relationships: [
          {
            foreignKeyName: 'portfolio_items_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'creator_profiles';
            referencedColumns: ['profile_id'];
          },
        ];
      };
      profile_contacts: {
        Row: {
          email: string | null;
          phone: string | null;
          profile_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          email?: string | null;
          phone?: string | null;
          profile_id: string;
          updated_at?: string;
        };
        Update: {
          email?: string | null;
          phone?: string | null;
          profile_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profile_contacts_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          account_type: Database['public']['Enums']['account_type'] | null;
          avatar_path: string | null;
          country: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          languages: string[];
          locale: Database['public']['Enums']['locale_code'];
          onboarded_at: string | null;
          status: Database['public']['Enums']['profile_status'];
          suspended_until: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_type?: Database['public']['Enums']['account_type'] | null;
          avatar_path?: string | null;
          country?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          languages?: string[];
          locale?: Database['public']['Enums']['locale_code'];
          onboarded_at?: string | null;
          status?: Database['public']['Enums']['profile_status'];
          suspended_until?: string | null;
          updated_at?: string;
        };
        Update: {
          account_type?: Database['public']['Enums']['account_type'] | null;
          avatar_path?: string | null;
          country?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          languages?: string[];
          locale?: Database['public']['Enums']['locale_code'];
          onboarded_at?: string | null;
          status?: Database['public']['Enums']['profile_status'];
          suspended_until?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          created_at: string;
          endpoint: string;
          id: string;
          keys: NonNullable<Json>;
          user_agent: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          endpoint: string;
          id?: string;
          keys: NonNullable<Json>;
          user_agent?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          endpoint?: string;
          id?: string;
          keys?: NonNullable<Json>;
          user_agent?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'push_subscriptions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      question_presets: {
        Row: {
          job_type: Database['public']['Enums']['job_type'] | null;
          key: string;
          kind: Database['public']['Enums']['question_kind'];
          label_en: string;
          label_ko: string;
          options: Json | null;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          job_type?: Database['public']['Enums']['job_type'] | null;
          key: string;
          kind: Database['public']['Enums']['question_kind'];
          label_en: string;
          label_ko: string;
          options?: Json | null;
          sort_order?: number;
        };
        Update: {
          job_type?: Database['public']['Enums']['job_type'] | null;
          key?: string;
          kind?: Database['public']['Enums']['question_kind'];
          label_en?: string;
          label_ko?: string;
          options?: Json | null;
          sort_order?: number;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          created_at: string;
          detail: string | null;
          id: string;
          outcome: string | null;
          reason: Database['public']['Enums']['report_reason'];
          reporter_id: string;
          resolution: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          status: Database['public']['Enums']['report_status'];
          target_id: string;
          target_type: Database['public']['Enums']['report_target'];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          detail?: string | null;
          id?: string;
          outcome?: string | null;
          reason: Database['public']['Enums']['report_reason'];
          reporter_id: string;
          resolution?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database['public']['Enums']['report_status'];
          target_id: string;
          target_type: Database['public']['Enums']['report_target'];
        };
        Update: {
          created_at?: string;
          detail?: string | null;
          id?: string;
          outcome?: string | null;
          reason?: Database['public']['Enums']['report_reason'];
          reporter_id?: string;
          resolution?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database['public']['Enums']['report_status'];
          target_id?: string;
          target_type?: Database['public']['Enums']['report_target'];
        };
        Relationships: [
          {
            foreignKeyName: 'reports_reporter_id_fkey';
            columns: ['reporter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_resolved_by_fkey';
            columns: ['resolved_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      reviews: {
        Row: {
          application_id: string;
          body: string | null;
          collaboration_id: string;
          creator_id: string;
          direction: Database['public']['Enums']['review_direction'];
          hidden_at: string | null;
          id: string;
          org_id: string;
          payment_received: Database['public']['Enums']['payment_received'] | null;
          published_at: string | null;
          rating: number;
          reviewer_id: string;
          status: Database['public']['Enums']['review_status'];
          submitted_at: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          body?: string | null;
          collaboration_id: string;
          creator_id: string;
          direction: Database['public']['Enums']['review_direction'];
          hidden_at?: string | null;
          id?: string;
          org_id: string;
          payment_received?: Database['public']['Enums']['payment_received'] | null;
          published_at?: string | null;
          rating: number;
          reviewer_id: string;
          status?: Database['public']['Enums']['review_status'];
          submitted_at?: string;
        };
        Update: {
          application_id?: string;
          body?: string | null;
          collaboration_id?: string;
          creator_id?: string;
          direction?: Database['public']['Enums']['review_direction'];
          hidden_at?: string | null;
          id?: string;
          org_id?: string;
          payment_received?: Database['public']['Enums']['payment_received'] | null;
          published_at?: string | null;
          rating?: number;
          reviewer_id?: string;
          status?: Database['public']['Enums']['review_status'];
          submitted_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reviews_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: false;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_collaboration_id_fkey';
            columns: ['collaboration_id'];
            isOneToOne: false;
            referencedRelation: 'collaborations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'creator_profiles';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'reviews_org_id_fkey';
            columns: ['org_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_reviewer_id_fkey';
            columns: ['reviewer_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      saved_jobs: {
        Row: {
          created_at: string;
          creator_id: string;
          job_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          creator_id: string;
          job_id: string;
        };
        Update: {
          created_at?: string;
          creator_id?: string;
          job_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'saved_jobs_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'creator_profiles';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'saved_jobs_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: false;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
        ];
      };
      service_feedback: {
        Row: {
          body: string;
          category: Database['public']['Enums']['feedback_category'];
          created_at: string;
          id: string;
          internal_note: string | null;
          page_url: string | null;
          replied_at: string | null;
          reply: string | null;
          screenshot_paths: string[];
          status: Database['public']['Enums']['feedback_status'];
          user_agent: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          category: Database['public']['Enums']['feedback_category'];
          created_at?: string;
          id?: string;
          internal_note?: string | null;
          page_url?: string | null;
          replied_at?: string | null;
          reply?: string | null;
          screenshot_paths?: string[];
          status?: Database['public']['Enums']['feedback_status'];
          user_agent?: string | null;
          user_id: string;
        };
        Update: {
          body?: string;
          category?: Database['public']['Enums']['feedback_category'];
          created_at?: string;
          id?: string;
          internal_note?: string | null;
          page_url?: string | null;
          replied_at?: string | null;
          reply?: string | null;
          screenshot_paths?: string[];
          status?: Database['public']['Enums']['feedback_status'];
          user_agent?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'service_feedback_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      social_accounts: {
        Row: {
          created_at: string;
          creator_id: string;
          description: string | null;
          id: string;
          is_dedicated_app_account: boolean;
          label: string | null;
          platform: Database['public']['Enums']['platform'];
          sort_order: number;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          creator_id: string;
          description?: string | null;
          id?: string;
          is_dedicated_app_account?: boolean;
          label?: string | null;
          platform: Database['public']['Enums']['platform'];
          sort_order?: number;
          url: string;
        };
        Update: {
          created_at?: string;
          creator_id?: string;
          description?: string | null;
          id?: string;
          is_dedicated_app_account?: boolean;
          label?: string | null;
          platform?: Database['public']['Enums']['platform'];
          sort_order?: number;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'social_accounts_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'creator_profiles';
            referencedColumns: ['profile_id'];
          },
        ];
      };
      translation_usage: {
        Row: {
          chars: number;
          month: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          chars?: number;
          month: string;
          updated_at?: string;
        };
        Update: {
          chars?: number;
          month?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      translation_user_daily: {
        Row: {
          count: number;
          day: string;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          count?: number;
          day: string;
          profile_id: string;
        };
        Update: {
          count?: number;
          day?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'translation_user_daily_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      translations: {
        Row: {
          created_at: string;
          engine: string;
          id: string;
          source_hash: string;
          source_id: string;
          source_type: Database['public']['Enums']['translation_source'];
          target_lang: Database['public']['Enums']['locale_code'];
          text: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          engine?: string;
          id?: string;
          source_hash: string;
          source_id: string;
          source_type: Database['public']['Enums']['translation_source'];
          target_lang: Database['public']['Enums']['locale_code'];
          text: string;
        };
        Update: {
          created_at?: string;
          engine?: string;
          id?: string;
          source_hash?: string;
          source_id?: string;
          source_type?: Database['public']['Enums']['translation_source'];
          target_lang?: Database['public']['Enums']['locale_code'];
          text?: string;
        };
        Relationships: [];
      };
      upload_requests: {
        Row: {
          created_at: string;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'upload_requests_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      user_warnings: {
        Row: {
          created_at: string;
          id: string;
          issued_by: string;
          profile_id: string;
          reason: string;
          report_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          issued_by: string;
          profile_id: string;
          reason: string;
          report_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          issued_by?: string;
          profile_id?: string;
          reason?: string;
          report_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'user_warnings_issued_by_fkey';
            columns: ['issued_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'user_warnings_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      verification_requests: {
        Row: {
          approved_via: Database['public']['Enums']['verification_approved_via'] | null;
          created_at: string;
          email_domain: string | null;
          evidence_paths: string[];
          id: string;
          methods: Database['public']['Enums']['verification_method'][];
          note: string | null;
          org_id: string;
          post_reviewed_at: string | null;
          review_note: string | null;
          reviewed_by: string | null;
          role_title: Database['public']['Enums']['member_role_title'];
          status: Database['public']['Enums']['verification_request_status'];
          submitted_by: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          approved_via?: Database['public']['Enums']['verification_approved_via'] | null;
          created_at?: string;
          email_domain?: string | null;
          evidence_paths?: string[];
          id?: string;
          methods: Database['public']['Enums']['verification_method'][];
          note?: string | null;
          org_id: string;
          post_reviewed_at?: string | null;
          review_note?: string | null;
          reviewed_by?: string | null;
          role_title: Database['public']['Enums']['member_role_title'];
          status?: Database['public']['Enums']['verification_request_status'];
          submitted_by: string;
          updated_at?: string;
        };
        Update: {
          approved_via?: Database['public']['Enums']['verification_approved_via'] | null;
          created_at?: string;
          email_domain?: string | null;
          evidence_paths?: string[];
          id?: string;
          methods?: Database['public']['Enums']['verification_method'][];
          note?: string | null;
          org_id?: string;
          post_reviewed_at?: string | null;
          review_note?: string | null;
          reviewed_by?: string | null;
          role_title?: Database['public']['Enums']['member_role_title'];
          status?: Database['public']['Enums']['verification_request_status'];
          submitted_by?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'verification_requests_org_id_fkey';
            columns: ['org_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'verification_requests_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'verification_requests_submitted_by_fkey';
            columns: ['submitted_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      warmup_templates: {
        Row: {
          org_id: string;
          steps: NonNullable<Json>;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          org_id: string;
          steps?: NonNullable<Json>;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          org_id?: string;
          steps?: NonNullable<Json>;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'warmup_templates_org_id_fkey';
            columns: ['org_id'];
            isOneToOne: true;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'warmup_templates_updated_by_fkey';
            columns: ['updated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      user_consents: {
        Row: {
          consent_type: Database['public']['Enums']['consent_type'] | null;
          created_at: string | null;
          document_version: string | null;
          granted: boolean | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'consent_records_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      accept_agreement: {
        Args: { p_agreement_id: string };
        Returns: Database['public']['Enums']['collaboration_stage'];
      };
      accept_member: { Args: { p_org_id: string; p_profile_id: string }; Returns: undefined };
      accept_org_invite: { Args: { p_accept: boolean; p_invite_id: string }; Returns: undefined };
      activate_collaboration: { Args: { p_collaboration_id: string }; Returns: undefined };
      admin_stats: { Args: { p_from: string; p_to: string }; Returns: Json };
      admin_user_facts: {
        Args: { p_user_ids: string[] };
        Returns: {
          applications: number;
          chat_rooms: number;
          drafts: number;
          email: string;
          jobs: number;
          provider: string;
          reports_received: number;
          selections: number;
          user_id: string;
        }[];
      };
      apply_to_job: {
        Args: {
          p_answers?: Json;
          p_cover_note?: string;
          p_job_id: string;
          p_offer_id?: string;
          p_portfolio_item_ids?: string[];
          p_sample_urls?: string[];
        };
        Returns: string;
      };
      block_conversation: { Args: { p_conversation_id: string }; Returns: undefined };
      change_application_status: {
        Args: {
          p_application_id: string;
          p_rejection_reason?: string;
          p_rejection_reason_code?: Database['public']['Enums']['rejection_reason_code'];
          p_to: Database['public']['Enums']['application_status'];
        };
        Returns: Json;
      };
      claim_email_outbox: {
        Args: { p_limit?: number };
        Returns: {
          attempts: number;
          display_name: string;
          email: string;
          id: string;
          link: string;
          locale: string;
          payload: Json;
          type: string;
          user_id: string;
        }[];
      };
      claim_message_push: {
        Args: { p_conversation_id: string; p_recipient_ids: string[] };
        Returns: string[];
      };
      close_job: { Args: { p_job_id: string }; Returns: undefined };
      complete_onboarding: {
        Args: {
          p_account_type: Database['public']['Enums']['account_type'];
          p_agency_name?: string;
          p_categories?: string[];
          p_consents: Json;
          p_country: string;
          p_display_name: string;
          p_document_version: string;
          p_handle?: string;
          p_ip?: unknown;
          p_languages: string[];
          p_manager_type?: Database['public']['Enums']['manager_type'];
          p_org_country?: string;
          p_org_industry?: string;
          p_org_join_id?: string;
          p_org_name?: string;
          p_org_website?: string;
          p_user_agent?: string;
        };
        Returns: undefined;
      };
      consume_upload_slot: { Args: Record<PropertyKey, never>; Returns: undefined };
      count_creators: {
        Args: {
          p_categories?: string[];
          p_country?: string;
          p_face?: Database['public']['Enums']['face_visibility'];
          p_language?: string;
          p_platforms?: Database['public']['Enums']['platform'][];
          p_q?: string;
        };
        Returns: number;
      };
      create_organization: {
        Args: { p_country?: string; p_industry?: string; p_name: string; p_website?: string };
        Returns: string;
      };
      decline_agreement: { Args: { p_agreement_id: string }; Returns: undefined };
      decline_offer: { Args: { p_offer_id: string }; Returns: undefined };
      due_file_cleanups: {
        Args: Record<PropertyKey, never>;
        Returns: {
          bucket: string;
          kind: string;
          paths: string[];
          ref_id: string;
        }[];
      };
      end_collaboration: { Args: { p_collaboration_id: string }; Returns: undefined };
      finish_email_outbox: {
        Args: { p_error?: string; p_id: string; p_provider_id?: string; p_result: string };
        Returns: undefined;
      };
      finish_file_cleanup: { Args: { p_id: string; p_kind: string }; Returns: undefined };
      get_job_questions_for_brand: {
        Args: { p_job_id: string };
        Returns: {
          created_at: string;
          help_text: string | null;
          id: string;
          job_id: string;
          kind: Database['public']['Enums']['question_kind'];
          knockout: Json | null;
          label: string;
          options: Json | null;
          preset_key: string | null;
          required: boolean;
          sort_order: number;
        }[];
        SetofOptions: {
          from: '*';
          to: 'job_questions';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      list_creator_reviews: {
        Args: { p_creator_id: string };
        Returns: {
          body: string;
          brand_name: string;
          id: string;
          job_title: string;
          published_at: string;
          rating: number;
        }[];
      };
      list_org_reviews: {
        Args: { p_org_id: string };
        Returns: {
          body: string;
          creator_name: string;
          id: string;
          job_title: string;
          published_at: string;
          rating: number;
        }[];
      };
      mark_conversation_read: { Args: { p_conversation_id: string }; Returns: undefined };
      moderate_job: {
        Args: { p_action: string; p_job_id: string; p_message?: string };
        Returns: undefined;
      };
      moderate_user: {
        Args: { p_action: string; p_note?: string; p_suspend_days?: number; p_user_id: string };
        Returns: undefined;
      };
      open_creator_profile: { Args: { p_handle: string }; Returns: string };
      org_review_stats: {
        Args: { p_org_ids: string[] };
        Returns: {
          average: number;
          org_id: string;
          review_count: number;
        }[];
      };
      orphan_storage_objects: {
        Args: { p_limit?: number; p_min_age?: string };
        Returns: {
          bucket_id: string;
          name: string;
        }[];
      };
      propose_agreement_change: {
        Args: {
          p_additional: string;
          p_collaboration_id: string;
          p_max_length_sec: number;
          p_note: string;
          p_pay_amount: number;
          p_pay_type: Database['public']['Enums']['pay_type'];
          p_product_shipping: boolean;
          p_usage_rights: Database['public']['Enums']['usage_rights'];
          p_video_count: number;
        };
        Returns: string;
      };
      publish_job: { Args: { p_job_id: string }; Returns: undefined };
      record_job_view: { Args: { p_job_id: string }; Returns: undefined };
      reply_to_feedback: { Args: { p_feedback_id: string; p_reply: string }; Returns: string };
      report_has_sample: {
        Args: { p_report_ids: string[] };
        Returns: {
          report_id: string;
        }[];
      };
      report_subjects: {
        Args: { p_report_ids: string[] };
        Returns: {
          job_id: string;
          person_id: string;
          report_id: string;
        }[];
      };
      resolve_report: {
        Args: { p_action: string; p_note: string; p_report_id: string; p_suspend_days?: number };
        Returns: Database['public']['Enums']['report_status'];
      };
      respond_agreement_change: {
        Args: { p_accept: boolean; p_agreement_id: string };
        Returns: number;
      };
      respond_to_chat_request: {
        Args: { p_accept: boolean; p_conversation_id: string };
        Returns: undefined;
      };
      reveal_user_contact: {
        Args: { p_reason: string; p_user_id: string };
        Returns: {
          email: string;
          phone: string;
        }[];
      };
      review_verification: {
        Args: { p_decision: string; p_note?: string; p_request_id: string };
        Returns: Database['public']['Enums']['verification_request_status'];
      };
      review_warmup_step: {
        Args: { p_approve: boolean; p_review_note?: string; p_step_id: string };
        Returns: undefined;
      };
      save_brand_identity: {
        Args: {
          p_address?: string;
          p_kind: Database['public']['Enums']['brand_identity_kind'];
          p_name: string;
          p_org_id: string;
          p_phone: string;
          p_registration_number?: string;
          p_representative?: string;
        };
        Returns: undefined;
      };
      save_creator_basic_info: { Args: { p_creator: Json; p_profile: Json }; Returns: undefined };
      save_creator_experiences: { Args: { p_experiences: Json }; Returns: Json };
      save_job_draft: {
        Args: {
          p_job: Json;
          p_job_id?: string;
          p_org_id: string;
          p_questions?: Json;
          p_warmup_steps?: Json;
        };
        Returns: string;
      };
      save_manager_profile: { Args: { p_manager: Json; p_profile: Json }; Returns: undefined };
      save_portfolio_items: { Args: { p_items: Json }; Returns: Json };
      save_social_accounts: { Args: { p_accounts: Json }; Returns: Json };
      search_creators: {
        Args: {
          p_categories?: string[];
          p_country?: string;
          p_face?: Database['public']['Enums']['face_visibility'];
          p_language?: string;
          p_page?: number;
          p_platforms?: Database['public']['Enums']['platform'][];
          p_q?: string;
        };
        Returns: {
          categories: string[];
          country: string;
          display_name: string;
          face_visibility: Database['public']['Enums']['face_visibility'];
          handle: string;
          headline: string;
          languages: string[];
          page: number;
          platforms: Database['public']['Enums']['platform'][];
          total_count: number;
        }[];
      };
      send_application_feedback: {
        Args: { p_application_id: string; p_body: string };
        Returns: string;
      };
      send_chat_request: {
        Args: { p_creator_id: string; p_job_id?: string; p_message: string; p_org_id: string };
        Returns: Json;
      };
      send_message: {
        Args: {
          p_attachments?: Json;
          p_body: string;
          p_conversation_id: string;
          p_job_id?: string;
        };
        Returns: string;
      };
      send_offer: {
        Args: { p_creator_id: string; p_job_id: string; p_message?: string };
        Returns: string;
      };
      set_job_translation: {
        Args: {
          p_brief: string;
          p_job_id: string;
          p_lang: Database['public']['Enums']['locale_code'];
          p_title: string;
        };
        Returns: undefined;
      };
      start_chat_with_selected: {
        Args: { p_collaboration_id: string; p_message: string };
        Returns: string;
      };
      submit_report: {
        Args: {
          p_detail?: string;
          p_reason: Database['public']['Enums']['report_reason'];
          p_target_id: string;
          p_target_type: Database['public']['Enums']['report_target'];
        };
        Returns: string;
      };
      submit_review: {
        Args: {
          p_application_id: string;
          p_body?: string;
          p_payment_received?: Database['public']['Enums']['payment_received'];
          p_rating: number;
        };
        Returns: Database['public']['Enums']['review_status'];
      };
      submit_verification: {
        Args: {
          p_evidence_paths?: string[];
          p_methods: Database['public']['Enums']['verification_method'][];
          p_note?: string;
          p_org_id: string;
          p_role_title: Database['public']['Enums']['member_role_title'];
        };
        Returns: string;
      };
      submit_warmup_step: {
        Args: {
          p_account_url?: string;
          p_add_to_profile?: boolean;
          p_note?: string;
          p_photo_paths?: string[];
          p_step_id: string;
        };
        Returns: Database['public']['Enums']['collaboration_stage'];
      };
      unblock_conversation: { Args: { p_conversation_id: string }; Returns: undefined };
      update_feedback: {
        Args: {
          p_feedback_id: string;
          p_internal_note?: string;
          p_status?: Database['public']['Enums']['feedback_status'];
        };
        Returns: undefined;
      };
      update_notification_setting: {
        Args: {
          p_document_version?: string;
          p_ip?: unknown;
          p_key: string;
          p_user_agent?: string;
          p_value: boolean;
        };
        Returns: Json;
      };
      update_open_job: {
        Args: { p_job: Json; p_job_id: string; p_questions?: Json; p_warmup_steps?: Json };
        Returns: undefined;
      };
      view_reported_sample: {
        Args: { p_reason: string; p_report_id: string };
        Returns: {
          url: string;
        }[];
      };
      withdraw_agreement_change: { Args: { p_agreement_id: string }; Returns: undefined };
      withdraw_application: { Args: { p_application_id: string }; Returns: undefined };
    };
    Enums: {
      account_type: 'creator' | 'company' | 'manager';
      agreement_side: 'brand' | 'creator';
      agreement_status: 'pending' | 'accepted' | 'declined' | 'withdrawn' | 'expired';
      application_status:
        'applied' | 'reviewing' | 'selected' | 'rejected' | 'withdrawn' | 'expired';
      block_side: 'creator' | 'brand';
      brand_identity_kind: 'business' | 'individual';
      collaboration_end_reason: 'agreement_declined' | 'agreement_expired';
      collaboration_kind: 'long_term' | 'single';
      collaboration_stage: 'agreement' | 'warmup' | 'review' | 'active' | 'ended';
      collaboration_step_kind: 'activity_account' | 'warmup';
      collaboration_step_status: 'todo' | 'submitted' | 'approved' | 'needs_revision';
      consent_source: 'signup' | 'settings' | 'unsubscribe_link' | 'reconfirm';
      consent_type:
        | 'age_14'
        | 'terms'
        | 'privacy'
        | 'overseas_transfer'
        | 'marketing_use'
        | 'job_info_email'
        | 'marketing_email';
      conversation_origin: 'application' | 'offer' | 'direct_request';
      conversation_status: 'pending' | 'active' | 'declined' | 'expired';
      currency_code: 'USD' | 'KRW' | 'EUR';
      delivery_channel: 'email' | 'webpush' | 'alimtalk' | 'sms';
      face_requirement: 'required' | 'not_allowed' | 'any';
      face_visibility: 'yes' | 'no' | 'any';
      feedback_category: 'bug' | 'inconvenience' | 'suggestion' | 'other';
      feedback_status: 'new' | 'reviewing' | 'planned' | 'done' | 'closed';
      invite_status: 'pending' | 'accepted' | 'declined' | 'expired';
      job_status: 'draft' | 'open' | 'closed' | 'filled';
      job_type: 'canvas_ugc' | 'single_ugc' | 'review_unboxing';
      legal_document_kind: 'terms' | 'privacy' | 'marketing';
      locale_code: 'ko' | 'en';
      manager_type: 'individual' | 'agency';
      member_role_title: 'employee' | 'external_manager';
      member_status: 'invited' | 'requested' | 'active';
      message_kind: 'user' | 'system' | 'offer' | 'brand_feedback';
      notification_category: 'essential' | 'job_info' | 'marketing' | 'legal';
      notification_group: 'progress' | 'account' | 'recommendation' | 'activity' | 'promotion';
      offer_status: 'pending' | 'accepted' | 'declined' | 'expired';
      org_role: 'owner' | 'admin' | 'manager';
      outbox_status: 'pending' | 'processing' | 'sent' | 'failed' | 'skipped';
      pay_type: 'per_video' | 'fixed';
      payment_received: 'received' | 'not_yet' | 'not_received';
      platform: 'tiktok' | 'instagram' | 'youtube';
      portfolio_kind: 'upload' | 'link';
      portfolio_visibility: 'public' | 'private';
      profile_status: 'active' | 'suspended';
      question_kind:
        'yes_no' | 'single_choice' | 'multi_choice' | 'number' | 'short_text' | 'long_text' | 'url';
      rejection_reason_code: 'not_matching' | 'sample_mismatch' | 'headcount_filled' | 'other';
      report_reason:
        | 'scam'
        | 'external_contact'
        | 'external_payment'
        | 'inappropriate'
        | 'impersonation'
        | 'other'
        | 'unpaid'
        | 'terms_mismatch'
        | 'content_misuse';
      report_status: 'open' | 'resolved' | 'dismissed';
      report_target:
        'user' | 'job' | 'message' | 'organization' | 'review' | 'conversation' | 'collaboration';
      review_direction: 'creator_to_brand' | 'brand_to_creator';
      review_status: 'submitted' | 'published' | 'hidden';
      translation_source: 'message' | 'job';
      usage_rights:
        'organic' | 'ads_30d' | 'ads_90d' | 'ads_180d' | 'ads_365d' | 'unlimited' | 'custom';
      verification_approved_via: 'admin' | 'domain_auto';
      verification_method:
        'domain_email' | 'business_registration' | 'brand_invite' | 'other_proof';
      verification_request_status: 'pending' | 'approved' | 'rejected' | 'needs_info' | 'revoked';
      verification_status: 'unverified' | 'pending' | 'verified' | 'rejected';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      account_type: ['creator', 'company', 'manager'],
      agreement_side: ['brand', 'creator'],
      agreement_status: ['pending', 'accepted', 'declined', 'withdrawn', 'expired'],
      application_status: ['applied', 'reviewing', 'selected', 'rejected', 'withdrawn', 'expired'],
      block_side: ['creator', 'brand'],
      brand_identity_kind: ['business', 'individual'],
      collaboration_end_reason: ['agreement_declined', 'agreement_expired'],
      collaboration_kind: ['long_term', 'single'],
      collaboration_stage: ['agreement', 'warmup', 'review', 'active', 'ended'],
      collaboration_step_kind: ['activity_account', 'warmup'],
      collaboration_step_status: ['todo', 'submitted', 'approved', 'needs_revision'],
      consent_source: ['signup', 'settings', 'unsubscribe_link', 'reconfirm'],
      consent_type: [
        'age_14',
        'terms',
        'privacy',
        'overseas_transfer',
        'marketing_use',
        'job_info_email',
        'marketing_email',
      ],
      conversation_origin: ['application', 'offer', 'direct_request'],
      conversation_status: ['pending', 'active', 'declined', 'expired'],
      currency_code: ['USD', 'KRW', 'EUR'],
      delivery_channel: ['email', 'webpush', 'alimtalk', 'sms'],
      face_requirement: ['required', 'not_allowed', 'any'],
      face_visibility: ['yes', 'no', 'any'],
      feedback_category: ['bug', 'inconvenience', 'suggestion', 'other'],
      feedback_status: ['new', 'reviewing', 'planned', 'done', 'closed'],
      invite_status: ['pending', 'accepted', 'declined', 'expired'],
      job_status: ['draft', 'open', 'closed', 'filled'],
      job_type: ['canvas_ugc', 'single_ugc', 'review_unboxing'],
      legal_document_kind: ['terms', 'privacy', 'marketing'],
      locale_code: ['ko', 'en'],
      manager_type: ['individual', 'agency'],
      member_role_title: ['employee', 'external_manager'],
      member_status: ['invited', 'requested', 'active'],
      message_kind: ['user', 'system', 'offer', 'brand_feedback'],
      notification_category: ['essential', 'job_info', 'marketing', 'legal'],
      notification_group: ['progress', 'account', 'recommendation', 'activity', 'promotion'],
      offer_status: ['pending', 'accepted', 'declined', 'expired'],
      org_role: ['owner', 'admin', 'manager'],
      outbox_status: ['pending', 'processing', 'sent', 'failed', 'skipped'],
      pay_type: ['per_video', 'fixed'],
      payment_received: ['received', 'not_yet', 'not_received'],
      platform: ['tiktok', 'instagram', 'youtube'],
      portfolio_kind: ['upload', 'link'],
      portfolio_visibility: ['public', 'private'],
      profile_status: ['active', 'suspended'],
      question_kind: [
        'yes_no',
        'single_choice',
        'multi_choice',
        'number',
        'short_text',
        'long_text',
        'url',
      ],
      rejection_reason_code: ['not_matching', 'sample_mismatch', 'headcount_filled', 'other'],
      report_reason: [
        'scam',
        'external_contact',
        'external_payment',
        'inappropriate',
        'impersonation',
        'other',
        'unpaid',
        'terms_mismatch',
        'content_misuse',
      ],
      report_status: ['open', 'resolved', 'dismissed'],
      report_target: [
        'user',
        'job',
        'message',
        'organization',
        'review',
        'conversation',
        'collaboration',
      ],
      review_direction: ['creator_to_brand', 'brand_to_creator'],
      review_status: ['submitted', 'published', 'hidden'],
      translation_source: ['message', 'job'],
      usage_rights: [
        'organic',
        'ads_30d',
        'ads_90d',
        'ads_180d',
        'ads_365d',
        'unlimited',
        'custom',
      ],
      verification_approved_via: ['admin', 'domain_auto'],
      verification_method: ['domain_email', 'business_registration', 'brand_invite', 'other_proof'],
      verification_request_status: ['pending', 'approved', 'rejected', 'needs_info', 'revoked'],
      verification_status: ['unverified', 'pending', 'verified', 'rejected'],
    },
  },
} as const;
