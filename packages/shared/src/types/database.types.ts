// Automatisch erzeugt mit `pnpm db:types` aus dem Supabase-Dev-Projekt.
// NICHT von Hand ändern. Nach jeder Schemaänderung neu erzeugen und committen.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.18';
  };
  public: {
    Tables: {
      companies: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          logo_path: string | null;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          logo_path?: string | null;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          logo_path?: string | null;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      email_outbox: {
        Row: {
          attempts: number;
          created_at: string;
          id: number;
          kind: Database['public']['Enums']['email_kind'];
          last_error: string | null;
          next_attempt_at: string;
          payload: NonNullable<Json>;
          recipient_user_id: string | null;
          sent_at: string | null;
          status: Database['public']['Enums']['notification_status'];
          waitlist_number: number | null;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          created_at?: string;
          id?: never;
          kind: Database['public']['Enums']['email_kind'];
          last_error?: string | null;
          next_attempt_at?: string;
          payload?: NonNullable<Json>;
          recipient_user_id?: string | null;
          sent_at?: string | null;
          status?: Database['public']['Enums']['notification_status'];
          waitlist_number?: number | null;
        };
        Update: {
          attempts?: number;
          created_at?: string;
          id?: never;
          kind?: Database['public']['Enums']['email_kind'];
          last_error?: string | null;
          next_attempt_at?: string;
          payload?: NonNullable<Json>;
          recipient_user_id?: string | null;
          sent_at?: string | null;
          status?: Database['public']['Enums']['notification_status'];
          waitlist_number?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'email_outbox_waitlist_number_fkey';
            columns: ['waitlist_number'];
            isOneToOne: false;
            referencedRelation: 'waitlist_entries';
            referencedColumns: ['number'];
          },
        ];
      };
      events: {
        Row: {
          category: Database['public']['Enums']['offer_category'];
          created_at: string;
          id: number;
          location_id: string;
          offer_id: string;
          seats: number | null;
          type: Database['public']['Enums']['event_type'];
          user_id: string | null;
          voucher_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          category: Database['public']['Enums']['offer_category'];
          created_at?: string;
          id?: never;
          location_id: string;
          offer_id: string;
          seats?: number | null;
          type: Database['public']['Enums']['event_type'];
          user_id?: string | null;
          voucher_id?: string | null;
        };
        Update: {
          category?: Database['public']['Enums']['offer_category'];
          created_at?: string;
          id?: never;
          location_id?: string;
          offer_id?: string;
          seats?: number | null;
          type?: Database['public']['Enums']['event_type'];
          user_id?: string | null;
          voucher_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'events_location_id_fkey';
            columns: ['location_id'];
            isOneToOne: false;
            referencedRelation: 'locations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'events_offer_id_fkey';
            columns: ['offer_id'];
            isOneToOne: false;
            referencedRelation: 'offers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'events_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'events_voucher_id_fkey';
            columns: ['voucher_id'];
            isOneToOne: false;
            referencedRelation: 'vouchers';
            referencedColumns: ['id'];
          },
        ];
      };
      favorite_categories: {
        Row: {
          category: Database['public']['Enums']['offer_category'];
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category: Database['public']['Enums']['offer_category'];
          created_at?: string;
          user_id: string;
        };
        Update: {
          category?: Database['public']['Enums']['offer_category'];
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'favorite_categories_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      favorite_locations: {
        Row: {
          created_at: string;
          location_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          location_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          location_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'favorite_locations_location_id_fkey';
            columns: ['location_id'];
            isOneToOne: false;
            referencedRelation: 'locations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'favorite_locations_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      favorite_offers: {
        Row: {
          created_at: string;
          offer_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          offer_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          offer_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'favorite_offers_offer_id_fkey';
            columns: ['offer_id'];
            isOneToOne: false;
            referencedRelation: 'offers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'favorite_offers_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      geocode_cache: {
        Row: {
          created_at: string;
          display_name: string | null;
          lat: number;
          lng: number;
          provider: string;
          query: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name?: string | null;
          lat: number;
          lng: number;
          provider?: string;
          query: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          lat?: number;
          lng?: number;
          provider?: string;
          query?: string;
        };
        Relationships: [];
      };
      locations: {
        Row: {
          account_user_id: string | null;
          city: string;
          company_id: string;
          created_at: string;
          id: string;
          image_paths: string[];
          lat: number | null;
          lng: number | null;
          name: string;
          phone: string | null;
          postal_code: string;
          status: Database['public']['Enums']['location_status'];
          status_changed_at: string | null;
          status_changed_by: string | null;
          status_reason: string | null;
          street: string;
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_user_id?: string | null;
          city: string;
          company_id: string;
          created_at?: string;
          id?: string;
          image_paths?: string[];
          lat?: number | null;
          lng?: number | null;
          name: string;
          phone?: string | null;
          postal_code: string;
          status?: Database['public']['Enums']['location_status'];
          status_changed_at?: string | null;
          status_changed_by?: string | null;
          status_reason?: string | null;
          street: string;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          account_user_id?: string | null;
          city?: string;
          company_id?: string;
          created_at?: string;
          id?: string;
          image_paths?: string[];
          lat?: number | null;
          lng?: number | null;
          name?: string;
          phone?: string | null;
          postal_code?: string;
          status?: Database['public']['Enums']['location_status'];
          status_changed_at?: string | null;
          status_changed_by?: string | null;
          status_reason?: string | null;
          street?: string;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'locations_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      notification_outbox: {
        Row: {
          attempts: number;
          created_at: string;
          id: number;
          last_error: string | null;
          next_attempt_at: string;
          offer_id: string | null;
          payload: NonNullable<Json>;
          recipient_user_id: string;
          sent_at: string | null;
          status: Database['public']['Enums']['notification_status'];
          type: Database['public']['Enums']['notification_type'];
          voucher_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          created_at?: string;
          id?: never;
          last_error?: string | null;
          next_attempt_at?: string;
          offer_id?: string | null;
          payload?: NonNullable<Json>;
          recipient_user_id: string;
          sent_at?: string | null;
          status?: Database['public']['Enums']['notification_status'];
          type: Database['public']['Enums']['notification_type'];
          voucher_id?: string | null;
        };
        Update: {
          attempts?: number;
          created_at?: string;
          id?: never;
          last_error?: string | null;
          next_attempt_at?: string;
          offer_id?: string | null;
          payload?: NonNullable<Json>;
          recipient_user_id?: string;
          sent_at?: string | null;
          status?: Database['public']['Enums']['notification_status'];
          type?: Database['public']['Enums']['notification_type'];
          voucher_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'notification_outbox_offer_id_fkey';
            columns: ['offer_id'];
            isOneToOne: false;
            referencedRelation: 'offers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notification_outbox_recipient_user_id_fkey';
            columns: ['recipient_user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notification_outbox_voucher_id_fkey';
            columns: ['voucher_id'];
            isOneToOne: false;
            referencedRelation: 'vouchers';
            referencedColumns: ['id'];
          },
        ];
      };
      offer_templates: {
        Row: {
          capacity: number;
          category: Database['public']['Enums']['offer_category'];
          created_at: string;
          deal_price_cents: number;
          description: string;
          duration_minutes: number;
          id: string;
          image_paths: string[];
          location_id: string;
          max_per_user: number;
          name: string;
          original_price_cents: number;
          title: string;
          type: Database['public']['Enums']['offer_type'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          capacity: number;
          category: Database['public']['Enums']['offer_category'];
          created_at?: string;
          deal_price_cents: number;
          description: string;
          duration_minutes: number;
          id?: string;
          image_paths?: string[];
          location_id: string;
          max_per_user: number;
          name: string;
          original_price_cents: number;
          title: string;
          type: Database['public']['Enums']['offer_type'];
          updated_at?: string;
        };
        Update: {
          capacity?: number;
          category?: Database['public']['Enums']['offer_category'];
          created_at?: string;
          deal_price_cents?: number;
          description?: string;
          duration_minutes?: number;
          id?: string;
          image_paths?: string[];
          location_id?: string;
          max_per_user?: number;
          name?: string;
          original_price_cents?: number;
          title?: string;
          type?: Database['public']['Enums']['offer_type'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'offer_templates_location_id_fkey';
            columns: ['location_id'];
            isOneToOne: false;
            referencedRelation: 'locations';
            referencedColumns: ['id'];
          },
        ];
      };
      offers: {
        Row: {
          address: string;
          capacity: number;
          category: Database['public']['Enums']['offer_category'];
          created_at: string;
          created_by: string | null;
          deal_price_cents: number;
          description: string;
          ends_at: string;
          id: string;
          image_paths: string[];
          lat: number;
          lng: number;
          location_id: string;
          max_per_user: number;
          original_price_cents: number;
          relevant_at: string | null;
          seats_taken: number;
          starts_at: string;
          status: Database['public']['Enums']['offer_status'];
          status_changed_at: string | null;
          status_changed_by: string | null;
          status_reason: string | null;
          title: string;
          type: Database['public']['Enums']['offer_type'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address: string;
          capacity: number;
          category: Database['public']['Enums']['offer_category'];
          created_at?: string;
          created_by?: string | null;
          deal_price_cents: number;
          description: string;
          ends_at: string;
          id?: string;
          image_paths?: string[];
          lat: number;
          lng: number;
          location_id: string;
          max_per_user?: number;
          original_price_cents: number;
          relevant_at?: never;
          seats_taken?: number;
          starts_at: string;
          status?: Database['public']['Enums']['offer_status'];
          status_changed_at?: string | null;
          status_changed_by?: string | null;
          status_reason?: string | null;
          title: string;
          type: Database['public']['Enums']['offer_type'];
          updated_at?: string;
        };
        Update: {
          address?: string;
          capacity?: number;
          category?: Database['public']['Enums']['offer_category'];
          created_at?: string;
          created_by?: string | null;
          deal_price_cents?: number;
          description?: string;
          ends_at?: string;
          id?: string;
          image_paths?: string[];
          lat?: number;
          lng?: number;
          location_id?: string;
          max_per_user?: number;
          original_price_cents?: number;
          relevant_at?: never;
          seats_taken?: number;
          starts_at?: string;
          status?: Database['public']['Enums']['offer_status'];
          status_changed_at?: string | null;
          status_changed_by?: string | null;
          status_reason?: string | null;
          title?: string;
          type?: Database['public']['Enums']['offer_type'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'offers_location_id_fkey';
            columns: ['location_id'];
            isOneToOne: false;
            referencedRelation: 'locations';
            referencedColumns: ['id'];
          },
        ];
      };
      paid_bookings: {
        Row: {
          amount_cents: number;
          cancel_reason: Database['public']['Enums']['booking_cancel_reason'] | null;
          cancelled_at: string | null;
          charge_id: string | null;
          commission_bps: number;
          commission_cents: number;
          created_at: string;
          currency: string;
          expired_at: string | null;
          id: string;
          location_id: string;
          offer_id: string;
          paid_at: string | null;
          paid_out_at: string | null;
          payment_intent_id: string | null;
          payout_cents: number | null;
          payout_due_at: string | null;
          refunded_at: string | null;
          reserved_until: string;
          seats: number;
          status: Database['public']['Enums']['booking_status'];
          unit_price_cents: number;
          updated_at: string;
          user_id: string | null;
          voucher_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          cancel_reason?: Database['public']['Enums']['booking_cancel_reason'] | null;
          cancelled_at?: string | null;
          charge_id?: string | null;
          commission_bps: number;
          commission_cents: number;
          created_at?: string;
          currency?: string;
          expired_at?: string | null;
          id?: string;
          location_id: string;
          offer_id: string;
          paid_at?: string | null;
          paid_out_at?: string | null;
          payment_intent_id?: string | null;
          payout_cents?: never;
          payout_due_at?: string | null;
          refunded_at?: string | null;
          reserved_until: string;
          seats: number;
          status?: Database['public']['Enums']['booking_status'];
          unit_price_cents: number;
          updated_at?: string;
          user_id?: string | null;
          voucher_id?: string | null;
        };
        Update: {
          amount_cents?: number;
          cancel_reason?: Database['public']['Enums']['booking_cancel_reason'] | null;
          cancelled_at?: string | null;
          charge_id?: string | null;
          commission_bps?: number;
          commission_cents?: number;
          created_at?: string;
          currency?: string;
          expired_at?: string | null;
          id?: string;
          location_id?: string;
          offer_id?: string;
          paid_at?: string | null;
          paid_out_at?: string | null;
          payment_intent_id?: string | null;
          payout_cents?: never;
          payout_due_at?: string | null;
          refunded_at?: string | null;
          reserved_until?: string;
          seats?: number;
          status?: Database['public']['Enums']['booking_status'];
          unit_price_cents?: number;
          updated_at?: string;
          user_id?: string | null;
          voucher_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'paid_bookings_location_id_fkey';
            columns: ['location_id'];
            isOneToOne: false;
            referencedRelation: 'locations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'paid_bookings_offer_id_fkey';
            columns: ['offer_id'];
            isOneToOne: false;
            referencedRelation: 'offers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'paid_bookings_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'paid_bookings_voucher_id_fkey';
            columns: ['voucher_id'];
            isOneToOne: true;
            referencedRelation: 'vouchers';
            referencedColumns: ['id'];
          },
        ];
      };
      payment_disputes: {
        Row: {
          amount_cents: number;
          booking_id: string | null;
          charge_id: string | null;
          closed_at: string | null;
          created_at: string;
          evidence_due_by: string | null;
          id: string;
          reason: string | null;
          stripe_dispute_id: string;
          stripe_status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          booking_id?: string | null;
          charge_id?: string | null;
          closed_at?: string | null;
          created_at?: string;
          evidence_due_by?: string | null;
          id?: string;
          reason?: string | null;
          stripe_dispute_id: string;
          stripe_status: string;
          updated_at?: string;
        };
        Update: {
          amount_cents?: number;
          booking_id?: string | null;
          charge_id?: string | null;
          closed_at?: string | null;
          created_at?: string;
          evidence_due_by?: string | null;
          id?: string;
          reason?: string | null;
          stripe_dispute_id?: string;
          stripe_status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payment_disputes_booking_id_fkey';
            columns: ['booking_id'];
            isOneToOne: false;
            referencedRelation: 'paid_bookings';
            referencedColumns: ['id'];
          },
        ];
      };
      payment_jobs: {
        Row: {
          attempts: number;
          booking_id: string;
          created_at: string;
          finished_at: string | null;
          id: number;
          kind: Database['public']['Enums']['payment_job_kind'];
          last_error: string | null;
          next_attempt_at: string;
          status: Database['public']['Enums']['payment_job_status'];
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          booking_id: string;
          created_at?: string;
          finished_at?: string | null;
          id?: never;
          kind: Database['public']['Enums']['payment_job_kind'];
          last_error?: string | null;
          next_attempt_at?: string;
          status?: Database['public']['Enums']['payment_job_status'];
        };
        Update: {
          attempts?: number;
          booking_id?: string;
          created_at?: string;
          finished_at?: string | null;
          id?: never;
          kind?: Database['public']['Enums']['payment_job_kind'];
          last_error?: string | null;
          next_attempt_at?: string;
          status?: Database['public']['Enums']['payment_job_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'payment_jobs_booking_id_fkey';
            columns: ['booking_id'];
            isOneToOne: false;
            referencedRelation: 'paid_bookings';
            referencedColumns: ['id'];
          },
        ];
      };
      payment_refunds: {
        Row: {
          amount_cents: number;
          booking_id: string;
          created_at: string;
          id: string;
          last_error: string | null;
          reason: Database['public']['Enums']['booking_cancel_reason'];
          refunded_at: string | null;
          status: Database['public']['Enums']['refund_status'];
          stripe_refund_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          booking_id: string;
          created_at?: string;
          id?: string;
          last_error?: string | null;
          reason: Database['public']['Enums']['booking_cancel_reason'];
          refunded_at?: string | null;
          status?: Database['public']['Enums']['refund_status'];
          stripe_refund_id?: string | null;
          updated_at?: string;
        };
        Update: {
          amount_cents?: number;
          booking_id?: string;
          created_at?: string;
          id?: string;
          last_error?: string | null;
          reason?: Database['public']['Enums']['booking_cancel_reason'];
          refunded_at?: string | null;
          status?: Database['public']['Enums']['refund_status'];
          stripe_refund_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payment_refunds_booking_id_fkey';
            columns: ['booking_id'];
            isOneToOne: true;
            referencedRelation: 'paid_bookings';
            referencedColumns: ['id'];
          },
        ];
      };
      payment_settings: {
        Row: {
          commission_bps: number;
          id: boolean;
          payments_enabled: boolean;
          payout_delay_hours: number;
          reservation_minutes: number;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          commission_bps?: number;
          id?: boolean;
          payments_enabled?: boolean;
          payout_delay_hours?: number;
          reservation_minutes?: number;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          commission_bps?: number;
          id?: boolean;
          payments_enabled?: boolean;
          payout_delay_hours?: number;
          reservation_minutes?: number;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'payment_settings_updated_by_fkey';
            columns: ['updated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      payment_transfers: {
        Row: {
          amount_cents: number;
          booking_id: string;
          created_at: string;
          destination_account_id: string;
          id: string;
          last_error: string | null;
          location_id: string;
          reversed_at: string | null;
          source_charge_id: string;
          status: Database['public']['Enums']['transfer_status'];
          stripe_reversal_id: string | null;
          stripe_transfer_id: string;
          transferred_at: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          booking_id: string;
          created_at?: string;
          destination_account_id: string;
          id?: string;
          last_error?: string | null;
          location_id: string;
          reversed_at?: string | null;
          source_charge_id: string;
          status?: Database['public']['Enums']['transfer_status'];
          stripe_reversal_id?: string | null;
          stripe_transfer_id: string;
          transferred_at?: string;
          updated_at?: string;
        };
        Update: {
          amount_cents?: number;
          booking_id?: string;
          created_at?: string;
          destination_account_id?: string;
          id?: string;
          last_error?: string | null;
          location_id?: string;
          reversed_at?: string | null;
          source_charge_id?: string;
          status?: Database['public']['Enums']['transfer_status'];
          stripe_reversal_id?: string | null;
          stripe_transfer_id?: string;
          transferred_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payment_transfers_booking_id_fkey';
            columns: ['booking_id'];
            isOneToOne: true;
            referencedRelation: 'paid_bookings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payment_transfers_location_id_fkey';
            columns: ['location_id'];
            isOneToOne: false;
            referencedRelation: 'locations';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          admin_block_reason: string | null;
          admin_blocked_until: string | null;
          age: number | null;
          avatar_path: string | null;
          block_no_shows: number;
          blocked_until: string | null;
          created_at: string;
          first_name: string | null;
          id: string;
          last_name: string | null;
          no_show_count: number;
          no_show_reset_at: string | null;
          role: Database['public']['Enums']['app_role'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          admin_block_reason?: string | null;
          admin_blocked_until?: string | null;
          age?: number | null;
          avatar_path?: string | null;
          block_no_shows?: number;
          blocked_until?: string | null;
          created_at?: string;
          first_name?: string | null;
          id: string;
          last_name?: string | null;
          no_show_count?: number;
          no_show_reset_at?: string | null;
          role?: Database['public']['Enums']['app_role'];
          updated_at?: string;
        };
        Update: {
          admin_block_reason?: string | null;
          admin_blocked_until?: string | null;
          age?: number | null;
          avatar_path?: string | null;
          block_no_shows?: number;
          blocked_until?: string | null;
          created_at?: string;
          first_name?: string | null;
          id?: string;
          last_name?: string | null;
          no_show_count?: number;
          no_show_reset_at?: string | null;
          role?: Database['public']['Enums']['app_role'];
          updated_at?: string;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          bookings: boolean;
          city: string | null;
          created_at: string;
          id: number;
          last_seen_at: string;
          locale: string;
          offers_consent_at: string | null;
          platform: Database['public']['Enums']['push_platform'];
          token: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bookings?: boolean;
          city?: string | null;
          created_at?: string;
          id?: never;
          last_seen_at?: string;
          locale?: string;
          offers_consent_at?: string | null;
          platform: Database['public']['Enums']['push_platform'];
          token: string;
          user_id: string;
        };
        Update: {
          bookings?: boolean;
          city?: string | null;
          created_at?: string;
          id?: never;
          last_seen_at?: string;
          locale?: string;
          offers_consent_at?: string | null;
          platform?: Database['public']['Enums']['push_platform'];
          token?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'push_tokens_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      review_reports: {
        Row: {
          comment: string | null;
          created_at: string;
          id: number;
          reason: Database['public']['Enums']['review_report_reason'];
          reporter_id: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          review_id: string;
        };
        ComputedFields: never;
        Insert: {
          comment?: string | null;
          created_at?: string;
          id?: never;
          reason: Database['public']['Enums']['review_report_reason'];
          reporter_id?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          review_id: string;
        };
        Update: {
          comment?: string | null;
          created_at?: string;
          id?: never;
          reason?: Database['public']['Enums']['review_report_reason'];
          reporter_id?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          review_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'review_reports_reporter_id_fkey';
            columns: ['reporter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_reports_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews';
            referencedColumns: ['id'];
          },
        ];
      };
      reviews: {
        Row: {
          comment: string | null;
          created_at: string;
          hidden_at: string | null;
          hidden_by: string | null;
          hidden_reason: string | null;
          id: string;
          location_id: string;
          rating: number;
          updated_at: string;
          user_id: string;
          voucher_id: string;
        };
        ComputedFields: never;
        Insert: {
          comment?: string | null;
          created_at?: string;
          hidden_at?: string | null;
          hidden_by?: string | null;
          hidden_reason?: string | null;
          id?: string;
          location_id: string;
          rating: number;
          updated_at?: string;
          user_id: string;
          voucher_id: string;
        };
        Update: {
          comment?: string | null;
          created_at?: string;
          hidden_at?: string | null;
          hidden_by?: string | null;
          hidden_reason?: string | null;
          id?: string;
          location_id?: string;
          rating?: number;
          updated_at?: string;
          user_id?: string;
          voucher_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reviews_location_id_fkey';
            columns: ['location_id'];
            isOneToOne: false;
            referencedRelation: 'locations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_voucher_id_fkey';
            columns: ['voucher_id'];
            isOneToOne: true;
            referencedRelation: 'vouchers';
            referencedColumns: ['id'];
          },
        ];
      };
      settings: {
        Row: {
          block_days: number;
          cancel_deadline_hours: number;
          emails_enabled: boolean;
          id: boolean;
          launch_at: string | null;
          max_active_vouchers: number;
          max_claims_per_day: number;
          min_app_version: string | null;
          min_discount_percent: number;
          no_show_limit: number;
          reminder_hours_before: number;
          updated_at: string;
          updated_by: string | null;
          waitlist_captcha: boolean;
        };
        ComputedFields: never;
        Insert: {
          block_days?: number;
          cancel_deadline_hours?: number;
          emails_enabled?: boolean;
          id?: boolean;
          launch_at?: string | null;
          max_active_vouchers?: number;
          max_claims_per_day?: number;
          min_app_version?: string | null;
          min_discount_percent?: number;
          no_show_limit?: number;
          reminder_hours_before?: number;
          updated_at?: string;
          updated_by?: string | null;
          waitlist_captcha?: boolean;
        };
        Update: {
          block_days?: number;
          cancel_deadline_hours?: number;
          emails_enabled?: boolean;
          id?: boolean;
          launch_at?: string | null;
          max_active_vouchers?: number;
          max_claims_per_day?: number;
          min_app_version?: string | null;
          min_discount_percent?: number;
          no_show_limit?: number;
          reminder_hours_before?: number;
          updated_at?: string;
          updated_by?: string | null;
          waitlist_captcha?: boolean;
        };
        Relationships: [];
      };
      stripe_accounts: {
        Row: {
          charges_enabled: boolean;
          created_at: string;
          details_submitted: boolean;
          disabled_reason: string | null;
          is_ready: boolean | null;
          location_id: string;
          payouts_enabled: boolean;
          requirements_due: string[];
          stripe_account_id: string;
          synced_at: string | null;
          transfers_active: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          charges_enabled?: boolean;
          created_at?: string;
          details_submitted?: boolean;
          disabled_reason?: string | null;
          is_ready?: never;
          location_id: string;
          payouts_enabled?: boolean;
          requirements_due?: string[];
          stripe_account_id: string;
          synced_at?: string | null;
          transfers_active?: boolean;
          updated_at?: string;
        };
        Update: {
          charges_enabled?: boolean;
          created_at?: string;
          details_submitted?: boolean;
          disabled_reason?: string | null;
          is_ready?: never;
          location_id?: string;
          payouts_enabled?: boolean;
          requirements_due?: string[];
          stripe_account_id?: string;
          synced_at?: string | null;
          transfers_active?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'stripe_accounts_location_id_fkey';
            columns: ['location_id'];
            isOneToOne: true;
            referencedRelation: 'locations';
            referencedColumns: ['id'];
          },
        ];
      };
      stripe_webhook_events: {
        Row: {
          attempts: number;
          event_id: string;
          last_error: string | null;
          livemode: boolean;
          processed_at: string | null;
          received_at: string;
          stripe_created_at: string | null;
          type: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          event_id: string;
          last_error?: string | null;
          livemode?: boolean;
          processed_at?: string | null;
          received_at?: string;
          stripe_created_at?: string | null;
          type: string;
        };
        Update: {
          attempts?: number;
          event_id?: string;
          last_error?: string | null;
          livemode?: boolean;
          processed_at?: string | null;
          received_at?: string;
          stripe_created_at?: string | null;
          type?: string;
        };
        Relationships: [];
      };
      support_conversations: {
        Row: {
          ai_allowed: boolean;
          created_at: string;
          guest_read_at: string | null;
          handed_over_at: string | null;
          id: string;
          last_activity_at: string;
          locale: string;
          status: Database['public']['Enums']['support_status'];
          user_id: string;
          waiting_since: string | null;
        };
        ComputedFields: never;
        Insert: {
          ai_allowed?: boolean;
          created_at?: string;
          guest_read_at?: string | null;
          handed_over_at?: string | null;
          id?: string;
          last_activity_at?: string;
          locale?: string;
          status?: Database['public']['Enums']['support_status'];
          user_id: string;
          waiting_since?: string | null;
        };
        Update: {
          ai_allowed?: boolean;
          created_at?: string;
          guest_read_at?: string | null;
          handed_over_at?: string | null;
          id?: string;
          last_activity_at?: string;
          locale?: string;
          status?: Database['public']['Enums']['support_status'];
          user_id?: string;
          waiting_since?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'support_conversations_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      support_messages: {
        Row: {
          author: Database['public']['Enums']['support_author'];
          body: string;
          buttons: NonNullable<Json>;
          conversation_id: string;
          created_at: string;
          helpful: boolean | null;
          id: string;
          needs_human: boolean;
          reply_to: string | null;
          team_user_id: string | null;
          topic: string | null;
        };
        ComputedFields: never;
        Insert: {
          author: Database['public']['Enums']['support_author'];
          body: string;
          buttons?: NonNullable<Json>;
          conversation_id: string;
          created_at?: string;
          helpful?: boolean | null;
          id?: string;
          needs_human?: boolean;
          reply_to?: string | null;
          team_user_id?: string | null;
          topic?: string | null;
        };
        Update: {
          author?: Database['public']['Enums']['support_author'];
          body?: string;
          buttons?: NonNullable<Json>;
          conversation_id?: string;
          created_at?: string;
          helpful?: boolean | null;
          id?: string;
          needs_human?: boolean;
          reply_to?: string | null;
          team_user_id?: string | null;
          topic?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'support_messages_conversation_id_fkey';
            columns: ['conversation_id'];
            isOneToOne: false;
            referencedRelation: 'support_conversations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'support_messages_reply_to_fkey';
            columns: ['reply_to'];
            isOneToOne: true;
            referencedRelation: 'support_messages';
            referencedColumns: ['id'];
          },
        ];
      };
      vouchers: {
        Row: {
          cancel_reason: Database['public']['Enums']['voucher_cancel_reason'] | null;
          cancelled_at: string | null;
          claimed_at: string;
          expired_at: string | null;
          id: string;
          no_show_at: string | null;
          no_show_by: string | null;
          offer_id: string;
          redeemed_at: string | null;
          redeemed_by: string | null;
          seats: number;
          short_code: string;
          status: Database['public']['Enums']['voucher_status'];
          token: string;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cancel_reason?: Database['public']['Enums']['voucher_cancel_reason'] | null;
          cancelled_at?: string | null;
          claimed_at?: string;
          expired_at?: string | null;
          id?: string;
          no_show_at?: string | null;
          no_show_by?: string | null;
          offer_id: string;
          redeemed_at?: string | null;
          redeemed_by?: string | null;
          seats: number;
          short_code: string;
          status?: Database['public']['Enums']['voucher_status'];
          token: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          cancel_reason?: Database['public']['Enums']['voucher_cancel_reason'] | null;
          cancelled_at?: string | null;
          claimed_at?: string;
          expired_at?: string | null;
          id?: string;
          no_show_at?: string | null;
          no_show_by?: string | null;
          offer_id?: string;
          redeemed_at?: string | null;
          redeemed_by?: string | null;
          seats?: number;
          short_code?: string;
          status?: Database['public']['Enums']['voucher_status'];
          token?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'vouchers_offer_id_fkey';
            columns: ['offer_id'];
            isOneToOne: false;
            referencedRelation: 'offers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'vouchers_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      waitlist_entries: {
        Row: {
          categories: Database['public']['Enums']['offer_category'][];
          city: Database['public']['Enums']['waitlist_city'];
          confirmed_at: string | null;
          created_at: string;
          email: string;
          figure: string;
          invited_by: number | null;
          launch_mail_at: string | null;
          locale: string;
          mail_token: string;
          number: number;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          categories?: Database['public']['Enums']['offer_category'][];
          city: Database['public']['Enums']['waitlist_city'];
          confirmed_at?: string | null;
          created_at?: string;
          email: string;
          figure: string;
          invited_by?: number | null;
          launch_mail_at?: string | null;
          locale?: string;
          mail_token?: string;
          number: number;
          token?: string;
        };
        Update: {
          categories?: Database['public']['Enums']['offer_category'][];
          city?: Database['public']['Enums']['waitlist_city'];
          confirmed_at?: string | null;
          created_at?: string;
          email?: string;
          figure?: string;
          invited_by?: number | null;
          launch_mail_at?: string | null;
          locale?: string;
          mail_token?: string;
          number?: number;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'waitlist_entries_invited_by_fkey';
            columns: ['invited_by'];
            isOneToOne: false;
            referencedRelation: 'waitlist_entries';
            referencedColumns: ['number'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_support_ai: { Args: { p_version: string }; Returns: undefined };
      approve_location: {
        Args: { p_location_id: string; p_merge_into_company_id?: string };
        Returns: {
          account_user_id: string | null;
          city: string;
          company_id: string;
          created_at: string;
          id: string;
          image_paths: string[];
          lat: number | null;
          lng: number | null;
          name: string;
          phone: string | null;
          postal_code: string;
          status: Database['public']['Enums']['location_status'];
          status_changed_at: string | null;
          status_changed_by: string | null;
          status_reason: string | null;
          street: string;
          updated_at: string;
          website: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'locations';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      attach_payment_intent: {
        Args: { p_booking_id: string; p_payment_intent_id: string };
        Returns: {
          amount_cents: number;
          cancel_reason: Database['public']['Enums']['booking_cancel_reason'] | null;
          cancelled_at: string | null;
          charge_id: string | null;
          commission_bps: number;
          commission_cents: number;
          created_at: string;
          currency: string;
          expired_at: string | null;
          id: string;
          location_id: string;
          offer_id: string;
          paid_at: string | null;
          paid_out_at: string | null;
          payment_intent_id: string | null;
          payout_cents: number | null;
          payout_due_at: string | null;
          refunded_at: string | null;
          reserved_until: string;
          seats: number;
          status: Database['public']['Enums']['booking_status'];
          unit_price_cents: number;
          updated_at: string;
          user_id: string | null;
          voucher_id: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'paid_bookings';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      begin_support_draft: {
        Args: { p_conversation_id: string };
        Returns: {
          call_id: number;
          context: Json;
          history: Json;
          locale: string;
        }[];
      };
      begin_support_turn: {
        Args: { p_body: string; p_locale?: string; p_message_id: string };
        Returns: {
          answer_id: string;
          booking_ids: Json;
          call_id: number;
          context: Json;
          conversation_id: string;
          history: Json;
        }[];
      };
      block_user: {
        Args: { p_days: number; p_reason: string; p_user_id: string };
        Returns: string;
      };
      cancel_offer: { Args: { p_offer_id: string; p_reason?: string }; Returns: Json };
      cancel_paid_booking: {
        Args: { p_booking_id: string };
        Returns: {
          id: string;
          refund_amount_cents: number;
          status: Database['public']['Enums']['booking_status'];
        }[];
      };
      cancel_voucher: {
        Args: { p_voucher_id: string };
        Returns: {
          cancelled_at: string;
          id: string;
          offer_id: string;
          seats: number;
          status: Database['public']['Enums']['voucher_status'];
        }[];
      };
      claim_email_batch: {
        Args: { p_limit?: number };
        Returns: {
          attempts: number;
          email: string;
          first_name: string;
          kind: Database['public']['Enums']['email_kind'];
          locale: string;
          outbox_id: number;
          payload: Json;
        }[];
      };
      claim_payment_jobs: {
        Args: { p_booking_id?: string; p_limit?: number };
        Returns: {
          attempts: number;
          booking_id: string;
          charge_id: string;
          destination_account_id: string;
          job_id: number;
          kind: Database['public']['Enums']['payment_job_kind'];
          payment_intent_id: string;
          payout_cents: number;
          refund_amount_cents: number;
          stripe_transfer_id: string;
        }[];
      };
      claim_push_batch: {
        Args: { p_limit?: number };
        Returns: {
          attempts: number;
          locales: string[];
          notification_type: Database['public']['Enums']['notification_type'];
          offer_id: string;
          outbox_id: number;
          payload: Json;
          recipient_id: string;
          tokens: string[];
          voucher_id: string;
        }[];
      };
      claim_voucher: {
        Args: { p_offer_id: string; p_seats?: number };
        Returns: {
          claimed_at: string;
          id: string;
          offer_id: string;
          seats: number;
          short_code: string;
          status: Database['public']['Enums']['voucher_status'];
          token: string;
        }[];
      };
      close_my_support_conversation: { Args: Record<PropertyKey, never>; Returns: undefined };
      close_support: { Args: { p_conversation_id: string }; Returns: undefined };
      confirm_paid_booking: {
        Args: {
          p_amount_received: number;
          p_booking_id: string;
          p_charge_id: string;
          p_currency: string;
          p_payment_intent_id: string;
        };
        Returns: {
          booking_id: string;
          outcome: string;
          status: Database['public']['Enums']['booking_status'];
          voucher_id: string;
        }[];
      };
      confirm_waitlist_entry: { Args: { p_mail_token: string }; Returns: undefined };
      create_offer: {
        Args: {
          p_address: string;
          p_capacity: number;
          p_category: Database['public']['Enums']['offer_category'];
          p_deal_price_cents: number;
          p_description: string;
          p_ends_at: string;
          p_image_paths: string[];
          p_lat: number;
          p_lng: number;
          p_max_per_user: number;
          p_original_price_cents: number;
          p_starts_at: string;
          p_title: string;
          p_type: Database['public']['Enums']['offer_type'];
        };
        Returns: {
          address: string;
          capacity: number;
          category: Database['public']['Enums']['offer_category'];
          created_at: string;
          created_by: string | null;
          deal_price_cents: number;
          description: string;
          ends_at: string;
          id: string;
          image_paths: string[];
          lat: number;
          lng: number;
          location_id: string;
          max_per_user: number;
          original_price_cents: number;
          relevant_at: string | null;
          seats_taken: number;
          starts_at: string;
          status: Database['public']['Enums']['offer_status'];
          status_changed_at: string | null;
          status_changed_by: string | null;
          status_reason: string | null;
          title: string;
          type: Database['public']['Enums']['offer_type'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'offers';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_offer_template: {
        Args: {
          p_capacity: number;
          p_category: Database['public']['Enums']['offer_category'];
          p_deal_price_cents: number;
          p_description: string;
          p_duration_minutes: number;
          p_image_paths: string[];
          p_max_per_user: number;
          p_name: string;
          p_original_price_cents: number;
          p_title: string;
          p_type: Database['public']['Enums']['offer_type'];
        };
        Returns: {
          capacity: number;
          category: Database['public']['Enums']['offer_category'];
          created_at: string;
          deal_price_cents: number;
          description: string;
          duration_minutes: number;
          id: string;
          image_paths: string[];
          location_id: string;
          max_per_user: number;
          name: string;
          original_price_cents: number;
          title: string;
          type: Database['public']['Enums']['offer_type'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'offer_templates';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_review: {
        Args: { p_comment?: string; p_rating: number; p_voucher_id: string };
        Returns: {
          comment: string;
          created_at: string;
          id: string;
          location_id: string;
          rating: number;
          voucher_id: string;
        }[];
      };
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      delete_my_support_history: { Args: Record<PropertyKey, never>; Returns: undefined };
      delete_offer_template: { Args: { p_template_id: string }; Returns: undefined };
      dismiss_review_reports: { Args: { p_review_id: string }; Returns: number };
      finish_email_batch: { Args: { p_failed?: Json; p_sent_ids?: number[] }; Returns: Json };
      finish_payment_job: {
        Args: {
          p_error?: string;
          p_job_id: number;
          p_ok: boolean;
          p_permanent?: boolean;
          p_stripe_id?: string;
          p_stripe_status?: string;
        };
        Returns: undefined;
      };
      finish_push_batch: {
        Args: { p_failed?: Json; p_invalid_tokens?: string[]; p_sent_ids?: number[] };
        Returns: Json;
      };
      finish_support_call: {
        Args: {
          p_body?: string;
          p_buttons?: Json;
          p_call_id: number;
          p_error?: string;
          p_needs_human?: boolean;
          p_outcome: string;
          p_topic?: string;
          p_usage?: Json;
        };
        Returns: string;
      };
      finish_webhook_event: { Args: { p_error?: string; p_event_id: string }; Returns: undefined };
      get_admin_access: {
        Args: Record<PropertyKey, never>;
        Returns: {
          access: string;
          mfa_required: boolean;
        }[];
      };
      get_admin_metrics: { Args: { p_from?: string; p_to?: string }; Returns: Json };
      get_admin_payment_metrics: { Args: { p_from?: string; p_to?: string }; Returns: Json };
      get_email_status: { Args: Record<PropertyKey, never>; Returns: Json };
      get_location_bookings: {
        Args: { p_limit?: number; p_location_id?: string; p_offset?: number };
        Returns: {
          amount_cents: number;
          booking_id: string;
          cancel_reason: Database['public']['Enums']['booking_cancel_reason'];
          commission_cents: number;
          ends_at: string;
          first_name: string;
          last_initial: string;
          location_id: string;
          location_name: string;
          offer_id: string;
          offer_title: string;
          offer_type: Database['public']['Enums']['offer_type'];
          paid_at: string;
          payout_cents: number;
          payout_due_at: string;
          refund_status: Database['public']['Enums']['refund_status'];
          refunded_at: string;
          seats: number;
          short_code: string;
          starts_at: string;
          status: Database['public']['Enums']['booking_status'];
          transfer_status: Database['public']['Enums']['transfer_status'];
          transferred_at: string;
        }[];
      };
      get_location_ratings: {
        Args: { p_location_ids: string[] };
        Returns: {
          average_rating: number;
          location_id: string;
          review_count: number;
        }[];
      };
      get_locations_public: {
        Args: { p_location_ids: string[] };
        Returns: {
          city: string;
          company_description: string;
          company_id: string;
          company_logo_path: string;
          company_name: string;
          id: string;
          lat: number;
          lng: number;
          name: string;
          phone: string;
          postal_code: string;
          street: string;
          website: string;
        }[];
      };
      get_locations_public_with_images: {
        Args: { p_location_ids: string[] };
        Returns: {
          city: string;
          company_description: string;
          company_id: string;
          company_logo_path: string;
          company_name: string;
          id: string;
          image_paths: string[];
          lat: number;
          lng: number;
          name: string;
          phone: string;
          postal_code: string;
          street: string;
          website: string;
        }[];
      };
      get_my_account: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_review_reports: {
        Args: Record<PropertyKey, never>;
        Returns: {
          reported_at: string;
          resolved_at: string;
          review_id: string;
        }[];
      };
      get_my_review_summary: {
        Args: Record<PropertyKey, never>;
        Returns: {
          average_rating: number;
          hidden_count: number;
          last_30_days: number;
          rating_1: number;
          rating_2: number;
          rating_3: number;
          rating_4: number;
          rating_5: number;
          review_count: number;
        }[];
      };
      get_my_vouchers: {
        Args: Record<PropertyKey, never>;
        Returns: {
          address: string;
          can_cancel: boolean;
          cancel_deadline: string;
          cancel_reason: Database['public']['Enums']['voucher_cancel_reason'];
          cancelled_at: string;
          claimed_at: string;
          company_name: string;
          cover_image_path: string;
          ends_at: string;
          id: string;
          lat: number;
          lng: number;
          location_id: string;
          location_name: string;
          offer_id: string;
          offer_status: Database['public']['Enums']['offer_status'];
          offer_title: string;
          offer_type: Database['public']['Enums']['offer_type'];
          redeemed_at: string;
          seats: number;
          short_code: string;
          starts_at: string;
          status: Database['public']['Enums']['voucher_status'];
          token: string;
        }[];
      };
      get_offer: {
        Args: { p_offer_id: string };
        Returns: {
          address: string;
          capacity: number;
          category: Database['public']['Enums']['offer_category'];
          company_description: string;
          company_id: string;
          company_logo_path: string;
          company_name: string;
          cover_image_path: string;
          deal_price_cents: number;
          description: string;
          discount_percent: number;
          ends_at: string;
          free_seats: number;
          id: string;
          image_paths: string[];
          is_claimable: boolean;
          lat: number;
          lng: number;
          location_city: string;
          location_id: string;
          location_name: string;
          location_phone: string;
          location_postal_code: string;
          location_street: string;
          location_website: string;
          max_per_user: number;
          original_price_cents: number;
          relevant_at: string;
          starts_at: string;
          status: Database['public']['Enums']['offer_status'];
          status_reason: string;
          title: string;
          type: Database['public']['Enums']['offer_type'];
        }[];
      };
      get_offer_participants: {
        Args: { p_offer_id: string };
        Returns: {
          claimed_at: string;
          first_name: string;
          last_initial: string;
          no_show_at: string;
          redeemed_at: string;
          seats: number;
          short_code: string;
          status: Database['public']['Enums']['voucher_status'];
          voucher_id: string;
        }[];
      };
      get_offer_participants_paid: {
        Args: { p_offer_id: string };
        Returns: {
          amount_cents: number;
          booking_id: string;
          booking_status: Database['public']['Enums']['booking_status'];
          claimed_at: string;
          first_name: string;
          is_paid: boolean;
          last_initial: string;
          no_show_at: string;
          redeemed_at: string;
          seats: number;
          short_code: string;
          status: Database['public']['Enums']['voucher_status'];
          voucher_id: string;
        }[];
      };
      get_operating_status: { Args: Record<PropertyKey, never>; Returns: Json };
      get_payment_settings: {
        Args: Record<PropertyKey, never>;
        Returns: {
          commission_bps: number;
          payments_enabled: boolean;
          payout_delay_hours: number;
          reservation_minutes: number;
        }[];
      };
      get_pending_location_contacts: {
        Args: Record<PropertyKey, never>;
        Returns: {
          contact_email: string;
          location_id: string;
        }[];
      };
      get_settings: {
        Args: Record<PropertyKey, never>;
        Returns: {
          block_days: number;
          cancel_deadline_hours: number;
          emails_enabled: boolean;
          id: boolean;
          launch_at: string | null;
          max_active_vouchers: number;
          max_claims_per_day: number;
          min_app_version: string | null;
          min_discount_percent: number;
          no_show_limit: number;
          reminder_hours_before: number;
          updated_at: string;
          updated_by: string | null;
          waitlist_captcha: boolean;
        };
        SetofOptions: {
          from: '*';
          to: 'settings';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      get_support_conversation: { Args: { p_conversation_id: string }; Returns: Json };
      get_support_state: {
        Args: Record<PropertyKey, never>;
        Returns: {
          ai_answers_left: number;
          ai_available: boolean;
          consent_version: string;
          unread: boolean;
        }[];
      };
      get_support_status: { Args: Record<PropertyKey, never>; Returns: Json };
      get_waitlist_entry: {
        Args: { p_token: string };
        Returns: {
          ahead: number;
          behind: number;
          categories: Database['public']['Enums']['offer_category'][];
          city: Database['public']['Enums']['waitlist_city'];
          confirmed: boolean;
          figure: string;
          invited: number;
          number: number;
          unconfirmed_email: string;
        }[];
      };
      get_waitlist_figure: {
        Args: { p_number: number };
        Returns: {
          category: Database['public']['Enums']['offer_category'];
          figure: string;
          invited: number;
          number: number;
        }[];
      };
      get_waitlist_metrics: { Args: Record<PropertyKey, never>; Returns: Json };
      get_waitlist_status: {
        Args: Record<PropertyKey, never>;
        Returns: {
          launch_at: string;
          next_number: number;
          partners: number;
          people: number;
          people_koeln: number;
          people_muenster: number;
        }[];
      };
      join_waitlist: {
        Args: {
          p_city: Database['public']['Enums']['waitlist_city'];
          p_email: string;
          p_figure: string;
          p_invited_by?: number;
          p_locale?: string;
        };
        Returns: {
          ahead: number;
          already_waiting: boolean;
          mail_sent: boolean;
          number: number;
          token: string;
        }[];
      };
      join_waitlist_checked: {
        Args: {
          p_city: Database['public']['Enums']['waitlist_city'];
          p_email: string;
          p_figure: string;
          p_invited_by?: number;
          p_ip?: string;
          p_locale?: string;
        };
        Returns: {
          ahead: number;
          already_waiting: boolean;
          mail_sent: boolean;
          number: number;
          token: string;
        }[];
      };
      leave_waitlist: { Args: { p_token: string }; Returns: undefined };
      list_location_reviews: {
        Args: { p_limit?: number; p_location_id: string; p_offset?: number };
        Returns: {
          author_name: string;
          comment: string;
          created_at: string;
          id: string;
          offer_title: string;
          rating: number;
        }[];
      };
      list_map_locations: {
        Args: Record<PropertyKey, never>;
        Returns: {
          city: string;
          company_name: string;
          cover_image_path: string;
          id: string;
          lat: number;
          lng: number;
          name: string;
          postal_code: string;
          street: string;
        }[];
      };
      list_my_reviews: {
        Args: {
          p_limit?: number;
          p_offset?: number;
          p_rating?: number;
          p_since?: string;
          p_sort?: string;
        };
        Returns: {
          author_name: string;
          comment: string;
          created_at: string;
          id: string;
          is_hidden: boolean;
          offer_id: string;
          offer_title: string;
          rating: number;
        }[];
      };
      list_offer_created_at: {
        Args: { p_offer_ids: string[] };
        Returns: {
          created_at: string;
          id: string;
        }[];
      };
      list_offers: {
        Args: {
          p_category?: Database['public']['Enums']['offer_category'];
          p_limit?: number;
          p_location_ids?: string[];
          p_offset?: number;
          p_only_available?: boolean;
        };
        Returns: {
          address: string;
          capacity: number;
          category: Database['public']['Enums']['offer_category'];
          company_id: string;
          company_logo_path: string;
          company_name: string;
          cover_image_path: string;
          deal_price_cents: number;
          discount_percent: number;
          ends_at: string;
          free_seats: number;
          id: string;
          image_paths: string[];
          lat: number;
          lng: number;
          location_id: string;
          location_name: string;
          max_per_user: number;
          original_price_cents: number;
          relevant_at: string;
          starts_at: string;
          title: string;
          type: Database['public']['Enums']['offer_type'];
        }[];
      };
      list_offers_v2: {
        Args: {
          p_category?: Database['public']['Enums']['offer_category'];
          p_limit?: number;
          p_location_ids?: string[];
          p_offset?: number;
          p_only_available?: boolean;
        };
        Returns: {
          address: string;
          capacity: number;
          category: Database['public']['Enums']['offer_category'];
          company_id: string;
          company_logo_path: string;
          company_name: string;
          cover_image_path: string;
          created_at: string;
          deal_price_cents: number;
          discount_percent: number;
          ends_at: string;
          free_seats: number;
          id: string;
          image_paths: string[];
          lat: number;
          lng: number;
          location_average_rating: number;
          location_id: string;
          location_name: string;
          location_review_count: number;
          max_per_user: number;
          original_price_cents: number;
          relevant_at: string;
          starts_at: string;
          title: string;
          type: Database['public']['Enums']['offer_type'];
        }[];
      };
      list_reported_reviews: {
        Args: Record<PropertyKey, never>;
        Returns: {
          author_id: string;
          author_name: string;
          comment: string;
          created_at: string;
          first_reported_at: string;
          location_id: string;
          location_name: string;
          rating: number;
          report_count: number;
          reports: Json;
          review_id: string;
        }[];
      };
      list_support_conversations: {
        Args: {
          p_limit?: number;
          p_offset?: number;
          p_status?: Database['public']['Enums']['support_status'];
        };
        Returns: {
          conversation_id: string;
          guest_name: string;
          handed_over: boolean;
          last_activity_at: string;
          last_author: Database['public']['Enums']['support_author'];
          last_body: string;
          locale: string;
          message_count: number;
          not_helpful_count: number;
          status: Database['public']['Enums']['support_status'];
          total_count: number;
          waiting_since: string;
        }[];
      };
      list_users: {
        Args: { p_limit?: number; p_offset?: number; p_only_blocked?: boolean; p_search?: string };
        Returns: {
          active_vouchers: number;
          blocked_until: string;
          created_at: string;
          email: string;
          first_name: string;
          last_name: string;
          location_name: string;
          no_show_count: number;
          no_shows: number;
          redeemed_vouchers: number;
          role: Database['public']['Enums']['app_role'];
          total_count: number;
          user_id: string;
        }[];
      };
      list_waitlist_figures: {
        Args: Record<PropertyKey, never>;
        Returns: {
          category: Database['public']['Enums']['offer_category'];
          figure: string;
          invited: number;
          number: number;
        }[];
      };
      log_offer_view: { Args: { p_offer_id: string }; Returns: undefined };
      mark_no_show: {
        Args: { p_voucher_id: string };
        Returns: {
          blocked_until: string;
          id: string;
          no_show_at: string;
          status: Database['public']['Enums']['voucher_status'];
          user_blocked: boolean;
        }[];
      };
      mark_paid_no_show: {
        Args: { p_voucher_id: string };
        Returns: {
          id: string;
          no_show_at: string;
          status: Database['public']['Enums']['voucher_status'];
        }[];
      };
      mark_support_read: { Args: { p_message_id: string }; Returns: undefined };
      open_waitlist_entry: { Args: { p_mail_token: string }; Returns: string };
      rate_support_answer: {
        Args: { p_helpful: boolean; p_message_id: string };
        Returns: undefined;
      };
      record_dispute: {
        Args: {
          p_amount_cents: number;
          p_charge_id: string;
          p_closed: boolean;
          p_evidence_due_by: string;
          p_payment_intent_id: string;
          p_reason: string;
          p_stripe_dispute_id: string;
          p_stripe_status: string;
        };
        Returns: {
          amount_cents: number;
          booking_id: string | null;
          charge_id: string | null;
          closed_at: string | null;
          created_at: string;
          evidence_due_by: string | null;
          id: string;
          reason: string | null;
          stripe_dispute_id: string;
          stripe_status: string;
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'payment_disputes';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      record_webhook_event: {
        Args: { p_created: string; p_event_id: string; p_livemode: boolean; p_type: string };
        Returns: boolean;
      };
      redeem_voucher: {
        Args: { p_code: string };
        Returns: {
          first_name: string;
          id: string;
          last_initial: string;
          offer_id: string;
          offer_title: string;
          redeemed_at: string;
          seats: number;
          short_code: string;
          status: Database['public']['Enums']['voucher_status'];
        }[];
      };
      register_company: {
        Args: {
          p_city: string;
          p_company_description?: string;
          p_company_name: string;
          p_lat?: number;
          p_lng?: number;
          p_location_name: string;
          p_phone?: string;
          p_postal_code: string;
          p_street: string;
          p_website?: string;
        };
        Returns: Json;
      };
      register_push_token: {
        Args: {
          p_bookings?: boolean;
          p_city?: string;
          p_locale?: string;
          p_offers?: boolean;
          p_platform: Database['public']['Enums']['push_platform'];
          p_token: string;
        };
        Returns: undefined;
      };
      register_stripe_account: {
        Args: { p_location_id: string; p_stripe_account_id: string };
        Returns: {
          charges_enabled: boolean;
          created_at: string;
          details_submitted: boolean;
          disabled_reason: string | null;
          is_ready: boolean | null;
          location_id: string;
          payouts_enabled: boolean;
          requirements_due: string[];
          stripe_account_id: string;
          synced_at: string | null;
          transfers_active: boolean;
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'stripe_accounts';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reject_location: { Args: { p_location_id: string; p_reason?: string }; Returns: Json };
      remove_offer: { Args: { p_offer_id: string; p_reason?: string }; Returns: Json };
      remove_waitlist_entry: { Args: { p_number: number }; Returns: undefined };
      reply_support: {
        Args: {
          p_body: string;
          p_conversation_id: string;
          p_last_message_id?: string;
          p_message_id?: string;
        };
        Returns: Database['public']['Enums']['support_status'];
      };
      report_review: {
        Args: {
          p_comment?: string;
          p_reason: Database['public']['Enums']['review_report_reason'];
          p_review_id: string;
        };
        Returns: undefined;
      };
      resend_waitlist_confirmation: { Args: { p_token: string }; Returns: boolean };
      revoke_support_ai: { Args: Record<PropertyKey, never>; Returns: undefined };
      send_launch_mails: { Args: { p_limit?: number }; Returns: number };
      send_support_message: {
        Args: { p_body?: string; p_locale?: string; p_message_id?: string };
        Returns: string;
      };
      send_test_email: { Args: Record<PropertyKey, never>; Returns: number };
      send_waitlist_test_mails: { Args: Record<PropertyKey, never>; Returns: undefined };
      set_admin_mfa_required: { Args: { p_required: boolean }; Returns: boolean };
      set_emails_enabled: { Args: { p_enabled: boolean }; Returns: boolean };
      set_launch_at: { Args: { p_launch_at?: string }; Returns: string };
      set_min_app_version: { Args: { p_version?: string }; Returns: string };
      set_review_hidden: {
        Args: { p_hidden: boolean; p_reason?: string; p_review_id: string };
        Returns: {
          hidden_at: string;
          hidden_reason: string;
          id: string;
        }[];
      };
      set_support_ai: {
        Args: { p_enabled: boolean; p_max_per_user?: number; p_max_total?: number };
        Returns: boolean;
      };
      set_waitlist_captcha: { Args: { p_enabled: boolean }; Returns: boolean };
      start_paid_booking: {
        Args: { p_offer_id: string; p_seats?: number };
        Returns: {
          amount_cents: number;
          commission_cents: number;
          currency: string;
          id: string;
          offer_id: string;
          reserved_until: string;
          seats: number;
          server_now: string;
          status: Database['public']['Enums']['booking_status'];
        }[];
      };
      sync_stripe_account: {
        Args: {
          p_charges_enabled: boolean;
          p_details_submitted: boolean;
          p_disabled_reason: string;
          p_payouts_enabled: boolean;
          p_requirements_due: string[];
          p_stripe_account_id: string;
          p_transfers_active: boolean;
        };
        Returns: {
          charges_enabled: boolean;
          created_at: string;
          details_submitted: boolean;
          disabled_reason: string | null;
          is_ready: boolean | null;
          location_id: string;
          payouts_enabled: boolean;
          requirements_due: string[];
          stripe_account_id: string;
          synced_at: string | null;
          transfers_active: boolean;
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'stripe_accounts';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      unblock_user: { Args: { p_user_id: string }; Returns: undefined };
      undo_no_show: {
        Args: { p_voucher_id: string };
        Returns: {
          id: string;
          status: Database['public']['Enums']['voucher_status'];
          user_unblocked: boolean;
        }[];
      };
      unregister_push_token: { Args: { p_token: string }; Returns: undefined };
      update_my_avatar: { Args: { p_path: string }; Returns: string };
      update_my_company: {
        Args: { p_description?: string; p_logo_path?: string; p_name: string };
        Returns: {
          created_at: string;
          description: string | null;
          id: string;
          logo_path: string | null;
          name: string;
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'companies';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_my_location: {
        Args: {
          p_city: string;
          p_lat?: number;
          p_lng?: number;
          p_name: string;
          p_phone?: string;
          p_postal_code: string;
          p_street: string;
          p_website?: string;
        };
        Returns: {
          account_user_id: string | null;
          city: string;
          company_id: string;
          created_at: string;
          id: string;
          image_paths: string[];
          lat: number | null;
          lng: number | null;
          name: string;
          phone: string | null;
          postal_code: string;
          status: Database['public']['Enums']['location_status'];
          status_changed_at: string | null;
          status_changed_by: string | null;
          status_reason: string | null;
          street: string;
          updated_at: string;
          website: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'locations';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_my_location_images: { Args: { p_image_paths: string[] }; Returns: string[] };
      update_my_profile: {
        Args: { p_first_name: string; p_last_name: string };
        Returns: {
          admin_block_reason: string | null;
          admin_blocked_until: string | null;
          age: number | null;
          avatar_path: string | null;
          block_no_shows: number;
          blocked_until: string | null;
          created_at: string;
          first_name: string | null;
          id: string;
          last_name: string | null;
          no_show_count: number;
          no_show_reset_at: string | null;
          role: Database['public']['Enums']['app_role'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'profiles';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_offer: {
        Args: {
          p_address: string;
          p_capacity: number;
          p_category: Database['public']['Enums']['offer_category'];
          p_deal_price_cents: number;
          p_description: string;
          p_ends_at: string;
          p_image_paths: string[];
          p_lat: number;
          p_lng: number;
          p_max_per_user: number;
          p_offer_id: string;
          p_original_price_cents: number;
          p_starts_at: string;
          p_title: string;
          p_type: Database['public']['Enums']['offer_type'];
        };
        Returns: {
          address: string;
          capacity: number;
          category: Database['public']['Enums']['offer_category'];
          created_at: string;
          created_by: string | null;
          deal_price_cents: number;
          description: string;
          ends_at: string;
          id: string;
          image_paths: string[];
          lat: number;
          lng: number;
          location_id: string;
          max_per_user: number;
          original_price_cents: number;
          relevant_at: string | null;
          seats_taken: number;
          starts_at: string;
          status: Database['public']['Enums']['offer_status'];
          status_changed_at: string | null;
          status_changed_by: string | null;
          status_reason: string | null;
          title: string;
          type: Database['public']['Enums']['offer_type'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'offers';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_offer_template: {
        Args: {
          p_capacity: number;
          p_category: Database['public']['Enums']['offer_category'];
          p_deal_price_cents: number;
          p_description: string;
          p_duration_minutes: number;
          p_image_paths: string[];
          p_max_per_user: number;
          p_name: string;
          p_original_price_cents: number;
          p_template_id: string;
          p_title: string;
          p_type: Database['public']['Enums']['offer_type'];
        };
        Returns: {
          capacity: number;
          category: Database['public']['Enums']['offer_category'];
          created_at: string;
          deal_price_cents: number;
          description: string;
          duration_minutes: number;
          id: string;
          image_paths: string[];
          location_id: string;
          max_per_user: number;
          name: string;
          original_price_cents: number;
          title: string;
          type: Database['public']['Enums']['offer_type'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'offer_templates';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_payment_settings: {
        Args: { p_commission_bps: number; p_payments_enabled: boolean };
        Returns: {
          commission_bps: number;
          payments_enabled: boolean;
          payout_delay_hours: number;
          reservation_minutes: number;
        }[];
      };
      update_refund_status: {
        Args: { p_error?: string; p_stripe_refund_id: string; p_stripe_status: string };
        Returns: undefined;
      };
      update_settings: {
        Args: {
          p_block_days: number;
          p_cancel_deadline_hours: number;
          p_max_active_vouchers?: number;
          p_max_claims_per_day?: number;
          p_min_discount_percent: number;
          p_no_show_limit: number;
          p_reminder_hours_before: number;
        };
        Returns: {
          block_days: number;
          cancel_deadline_hours: number;
          emails_enabled: boolean;
          id: boolean;
          launch_at: string | null;
          max_active_vouchers: number;
          max_claims_per_day: number;
          min_app_version: string | null;
          min_discount_percent: number;
          no_show_limit: number;
          reminder_hours_before: number;
          updated_at: string;
          updated_by: string | null;
          waitlist_captcha: boolean;
        };
        SetofOptions: {
          from: '*';
          to: 'settings';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_waitlist_entry: {
        Args: {
          p_categories?: Database['public']['Enums']['offer_category'][];
          p_figure?: string;
          p_token: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      app_role: 'nutzer' | 'standort' | 'admin';
      booking_cancel_reason:
        'nutzer' | 'angebot_abgesagt' | 'angebot_entfernt' | 'konto_geloescht' | 'zahlung_zu_spaet';
      booking_status:
        | 'reserviert'
        | 'abgelaufen'
        | 'bezahlt'
        | 'storniert'
        | 'erstattet'
        | 'eingeloest'
        | 'no_show'
        | 'ausgezahlt';
      email_kind:
        | 'antrag_neu'
        | 'standort_freigeschaltet'
        | 'standort_abgelehnt'
        | 'angebot_entfernt'
        | 'angebot_abgesagt'
        | 'bewertung_gemeldet'
        | 'bewertung_ausgeblendet'
        | 'meldung_bearbeitet'
        | 'konto_gesperrt'
        | 'test'
        | 'warteliste_bestaetigung'
        | 'warteliste_start'
        | 'support_anfrage'
        | 'support_antwort';
      event_type:
        'angebot_angesehen' | 'code_geholt' | 'code_storniert' | 'code_eingeloest' | 'no_show';
      location_status: 'pending' | 'approved' | 'rejected';
      notification_status: 'pending' | 'processing' | 'sent' | 'failed';
      notification_type:
        | 'angebot_abgesagt'
        | 'erinnerung'
        | 'neues_angebot'
        | 'erinnerung_vortag'
        | 'code_laeuft_ab'
        | 'neue_angebote'
        | 'support_antwort';
      offer_category:
        | 'kochen_essen'
        | 'sport_bewegung'
        | 'kreativ_workshops'
        | 'wellness_beauty'
        | 'kultur_events'
        | 'sonstiges';
      offer_status: 'aktiv' | 'abgesagt' | 'entfernt';
      offer_type: 'einzeltermin' | 'zeitraum';
      payment_job_kind: 'pi_abbrechen' | 'erstatten' | 'auszahlen' | 'auszahlung_zurueckholen';
      payment_job_status: 'offen' | 'laeuft' | 'erledigt' | 'fehlgeschlagen';
      push_platform: 'ios' | 'android' | 'web';
      refund_status: 'offen' | 'angefragt' | 'erstattet' | 'fehlgeschlagen';
      review_report_reason: 'beleidigung' | 'falsch' | 'spam' | 'persoenliche_daten' | 'sonstiges';
      support_author: 'gast' | 'ki' | 'team';
      support_status: 'offen' | 'wartet' | 'beantwortet' | 'erledigt';
      transfer_status: 'ueberwiesen' | 'zurueckholen' | 'zurueckgeholt' | 'fehlgeschlagen';
      voucher_cancel_reason: 'nutzer' | 'angebot_abgesagt' | 'angebot_entfernt' | 'konto_geloescht';
      voucher_status: 'aktiv' | 'storniert' | 'eingeloest' | 'no_show' | 'abgelaufen';
      waitlist_city: 'muenster' | 'koeln' | 'andere';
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
  public: {
    Enums: {
      app_role: ['nutzer', 'standort', 'admin'],
      booking_cancel_reason: [
        'nutzer',
        'angebot_abgesagt',
        'angebot_entfernt',
        'konto_geloescht',
        'zahlung_zu_spaet',
      ],
      booking_status: [
        'reserviert',
        'abgelaufen',
        'bezahlt',
        'storniert',
        'erstattet',
        'eingeloest',
        'no_show',
        'ausgezahlt',
      ],
      email_kind: [
        'antrag_neu',
        'standort_freigeschaltet',
        'standort_abgelehnt',
        'angebot_entfernt',
        'angebot_abgesagt',
        'bewertung_gemeldet',
        'bewertung_ausgeblendet',
        'meldung_bearbeitet',
        'konto_gesperrt',
        'test',
        'warteliste_bestaetigung',
        'warteliste_start',
        'support_anfrage',
        'support_antwort',
      ],
      event_type: [
        'angebot_angesehen',
        'code_geholt',
        'code_storniert',
        'code_eingeloest',
        'no_show',
      ],
      location_status: ['pending', 'approved', 'rejected'],
      notification_status: ['pending', 'processing', 'sent', 'failed'],
      notification_type: [
        'angebot_abgesagt',
        'erinnerung',
        'neues_angebot',
        'erinnerung_vortag',
        'code_laeuft_ab',
        'neue_angebote',
        'support_antwort',
      ],
      offer_category: [
        'kochen_essen',
        'sport_bewegung',
        'kreativ_workshops',
        'wellness_beauty',
        'kultur_events',
        'sonstiges',
      ],
      offer_status: ['aktiv', 'abgesagt', 'entfernt'],
      offer_type: ['einzeltermin', 'zeitraum'],
      payment_job_kind: ['pi_abbrechen', 'erstatten', 'auszahlen', 'auszahlung_zurueckholen'],
      payment_job_status: ['offen', 'laeuft', 'erledigt', 'fehlgeschlagen'],
      push_platform: ['ios', 'android', 'web'],
      refund_status: ['offen', 'angefragt', 'erstattet', 'fehlgeschlagen'],
      review_report_reason: ['beleidigung', 'falsch', 'spam', 'persoenliche_daten', 'sonstiges'],
      support_author: ['gast', 'ki', 'team'],
      support_status: ['offen', 'wartet', 'beantwortet', 'erledigt'],
      transfer_status: ['ueberwiesen', 'zurueckholen', 'zurueckgeholt', 'fehlgeschlagen'],
      voucher_cancel_reason: ['nutzer', 'angebot_abgesagt', 'angebot_entfernt', 'konto_geloescht'],
      voucher_status: ['aktiv', 'storniert', 'eingeloest', 'no_show', 'abgelaufen'],
      waitlist_city: ['muenster', 'koeln', 'andere'],
    },
  },
} as const;
