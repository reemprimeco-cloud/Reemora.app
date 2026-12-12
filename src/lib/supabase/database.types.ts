/**
 * Hand-authored to match supabase/migrations/*.sql exactly.
 * Regenerate with the Supabase CLI once the project is reachable:
 *   supabase gen types typescript --project-id <ref> > src/lib/supabase/database.types.ts
 */

import type {
  LoungeFunctions,
  LoungeTable,
  LoungeMemberRow,
  LoungeMembershipEventRow,
  LoungeFollowRow,
  LoungePostRow,
  LoungeCommentRow,
  LoungePostLikeRow,
  LoungeBookmarkRow,
  LoungeChatMessageRow,
  LoungeReportRow,
  LoungeNotificationRow,
  LoungeAchievementRow,
  LoungeMemberAchievementRow,
  LoungePointsRuleRow,
  LoungePointsLedgerRow,
  LoungeChallengeRow,
  LoungeChallengeEntryRow,
  LoungeChallengeVoteRow,
  LoungeChallengeAwardRow,
  LoungeAuditLogRow,
} from "@/lib/supabase/lounge.types";

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          phone: string | null;
          role: "admin" | "student";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          phone?: string | null;
          role?: "admin" | "student";
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["users"]["Insert"]>;
        Relationships: [];
      };
      instructors: {
        Row: {
          id: string;
          user_id: string | null;
          full_name: string;
          title: string | null;
          bio: string | null;
          photo_url: string | null;
          years_experience: number | null;
          is_lead: boolean;
          social_links: Json;
          timeline: Json;
          skills: string[];
          full_name_ar: string | null;
          title_ar: string | null;
          bio_ar: string | null;
          timeline_ar: Json;
          skills_ar: string[];
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          full_name: string;
          title?: string | null;
          bio?: string | null;
          photo_url?: string | null;
          years_experience?: number | null;
          is_lead?: boolean;
          social_links?: Json;
          timeline?: Json;
          skills?: string[];
          full_name_ar?: string | null;
          title_ar?: string | null;
          bio_ar?: string | null;
          timeline_ar?: Json;
          skills_ar?: string[];
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["instructors"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "instructors_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      seat_reservations: {
        Row: {
          id: string;
          course_id: string | null;
          full_name: string;
          email: string;
          phone: string;
          interest: string | null;
          skills: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id?: string | null;
          full_name: string;
          email: string;
          phone: string;
          interest?: string | null;
          skills?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["seat_reservations"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "seat_reservations_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          }
        ];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string | null;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["push_subscriptions"]["Insert"]>;
        Relationships: [];
      };
      private_session_requests: {
        Row: {
          id: string;
          course_id: string | null;
          full_name: string;
          email: string;
          phone: string;
          preferred_date: string | null;
          preferred_time: string | null;
          group_size: number | null;
          certificate_needed: boolean;
          notes: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id?: string | null;
          full_name: string;
          email: string;
          phone: string;
          preferred_date?: string | null;
          preferred_time?: string | null;
          group_size?: number | null;
          certificate_needed?: boolean;
          notes?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["private_session_requests"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "private_session_requests_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          }
        ];
      };
      course_waitlist: {
        Row: {
          id: string;
          course_id: string | null;
          course_schedule_id: string | null;
          full_name: string;
          phone: string;
          notified: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id?: string | null;
          course_schedule_id?: string | null;
          full_name: string;
          phone: string;
          notified?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["course_waitlist"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "course_waitlist_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "course_waitlist_course_schedule_id_fkey";
            columns: ["course_schedule_id"];
            isOneToOne: false;
            referencedRelation: "course_schedule";
            referencedColumns: ["id"];
          }
        ];
      };
      course_inquiries: {
        Row: {
          id: string;
          course_id: string | null;
          course_schedule_id: string | null;
          full_name: string;
          email: string;
          phone: string;
          message: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id?: string | null;
          course_schedule_id?: string | null;
          full_name: string;
          email: string;
          phone: string;
          message?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["course_inquiries"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "course_inquiries_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "course_inquiries_course_schedule_id_fkey";
            columns: ["course_schedule_id"];
            isOneToOne: false;
            referencedRelation: "course_schedule";
            referencedColumns: ["id"];
          }
        ];
      };
      certificates: {
        Row: {
          id: string;
          instructor_id: string;
          title: string;
          issuing_body: string | null;
          title_ar: string | null;
          issuing_body_ar: string | null;
          image_url: string | null;
          issue_date: string | null;
          credential_url: string | null;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          instructor_id: string;
          title: string;
          issuing_body?: string | null;
          title_ar?: string | null;
          issuing_body_ar?: string | null;
          image_url?: string | null;
          issue_date?: string | null;
          credential_url?: string | null;
          display_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["certificates"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "certificates_instructor_id_fkey";
            columns: ["instructor_id"];
            isOneToOne: false;
            referencedRelation: "instructors";
            referencedColumns: ["id"];
          }
        ];
      };
      course_categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          name_ar: string | null;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          name_ar?: string | null;
          display_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["course_categories"]["Insert"]>;
        Relationships: [];
      };
      courses: {
        Row: {
          id: string;
          slug: string;
          title: string;
          category_id: string | null;
          instructor_id: string | null;
          level: "Beginner" | "Intermediate" | "Advanced";
          duration_weeks: number;
          duration_days: number;
          duration_hours: number;
          price: number;
          currency: string;
          image_url: string | null;
          gallery_images: string[];
          short_description: string;
          description: string;
          curriculum: string[];
          title_ar: string | null;
          short_description_ar: string | null;
          description_ar: string | null;
          curriculum_ar: string[];
          is_published: boolean;
          registration_open: boolean;
          installments_enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          category_id?: string | null;
          instructor_id?: string | null;
          level: "Beginner" | "Intermediate" | "Advanced";
          /** Legacy — nothing reads it; duration is days + hours now.
           *  Defaults to 0 in the database (migration 0025). */
          duration_weeks?: number;
          duration_days?: number;
          duration_hours?: number;
          price: number;
          currency?: string;
          image_url?: string | null;
          gallery_images?: string[];
          short_description: string;
          description: string;
          curriculum?: string[];
          title_ar?: string | null;
          short_description_ar?: string | null;
          description_ar?: string | null;
          curriculum_ar?: string[];
          is_published?: boolean;
          registration_open?: boolean;
          installments_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["courses"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "courses_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "course_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "courses_instructor_id_fkey";
            columns: ["instructor_id"];
            isOneToOne: false;
            referencedRelation: "instructors";
            referencedColumns: ["id"];
          }
        ];
      };
      course_schedule: {
        Row: {
          id: string;
          course_id: string;
          start_date: string | null;
          end_date: string | null;
          session_days: string | null;
          session_time: string | null;
          location: string | null;
          seats_total: number;
          seats_available: number;
          discount_price: number | null;
          status: "upcoming" | "ongoing" | "completed" | "cancelled";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          start_date?: string | null;
          end_date?: string | null;
          session_days?: string | null;
          session_time?: string | null;
          location?: string | null;
          seats_total?: number;
          seats_available?: number;
          discount_price?: number | null;
          status?: "upcoming" | "ongoing" | "completed" | "cancelled";
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["course_schedule"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "course_schedule_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          }
        ];
      };
      course_archive: {
        Row: {
          id: string;
          course_id: string | null;
          course_schedule_id: string | null;
          course_title: string;
          start_date: string | null;
          end_date: string | null;
          session_days: string | null;
          session_time: string | null;
          location: string | null;
          seats_total: number | null;
          participants_count: number;
          seats_taken: number;
          confirmed_count: number;
          total_paid: number;
          currency: string;
          participants: Json;
          notes: string | null;
          archived_at: string;
        };
        Insert: {
          id?: string;
          course_id?: string | null;
          course_schedule_id?: string | null;
          course_title: string;
          start_date?: string | null;
          end_date?: string | null;
          session_days?: string | null;
          session_time?: string | null;
          location?: string | null;
          seats_total?: number | null;
          participants_count?: number;
          seats_taken?: number;
          confirmed_count?: number;
          total_paid?: number;
          currency?: string;
          participants?: Json;
          notes?: string | null;
          archived_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["course_archive"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "course_archive_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "course_archive_course_schedule_id_fkey";
            columns: ["course_schedule_id"];
            isOneToOne: false;
            referencedRelation: "course_schedule";
            referencedColumns: ["id"];
          }
        ];
      };
      registrations: {
        Row: {
          id: string;
          invoice_no: number;
          course_schedule_id: string;
          user_id: string | null;
          full_name: string;
          email: string;
          phone: string;
          seats: number;
          notes: string | null;
          amount: number;
          discount_amount: number;
          attendees: Json;
          currency: string;
          status: "pending" | "confirmed" | "cancelled" | "refunded" | "no_show" | "waitlist";
          payment_plan: "full" | "split_50_50";
          created_at: string;
        };
        Insert: {
          id?: string;
          invoice_no?: number;
          course_schedule_id: string;
          user_id?: string | null;
          full_name: string;
          email: string;
          phone: string;
          seats?: number;
          notes?: string | null;
          amount: number;
          discount_amount?: number;
          attendees?: Json;
          currency?: string;
          status?: "pending" | "confirmed" | "cancelled" | "refunded" | "no_show" | "waitlist";
          payment_plan?: "full" | "split_50_50";
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["registrations"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "registrations_course_schedule_id_fkey";
            columns: ["course_schedule_id"];
            isOneToOne: false;
            referencedRelation: "course_schedule";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registrations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      payments: {
        Row: {
          id: string;
          registration_id: string;
          amount: number;
          currency: string;
          status: "pending" | "paid" | "failed" | "refunded" | "cancelled";
          method: string;
          gateway_invoice_id: string | null;
          gateway_track_id: string | null;
          due_date: string | null;
          checkout_url: string | null;
          reminder_ready_at: string | null;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          registration_id: string;
          amount: number;
          currency?: string;
          status?: "pending" | "paid" | "failed" | "refunded" | "cancelled";
          method?: string;
          gateway_invoice_id?: string | null;
          gateway_track_id?: string | null;
          due_date?: string | null;
          checkout_url?: string | null;
          reminder_ready_at?: string | null;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["payments"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "payments_registration_id_fkey";
            columns: ["registration_id"];
            isOneToOne: false;
            referencedRelation: "registrations";
            referencedColumns: ["id"];
          }
        ];
      };
      payment_transactions: {
        Row: {
          id: string;
          payment_id: string;
          event_type: "created" | "callback" | "webhook" | "status_check" | "error" | "admin_action";
          status: string | null;
          raw_response: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          payment_id: string;
          event_type: "created" | "callback" | "webhook" | "status_check" | "error" | "admin_action";
          status?: string | null;
          raw_response?: Json | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["payment_transactions"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "payment_transactions_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: false;
            referencedRelation: "payments";
            referencedColumns: ["id"];
          }
        ];
      };
      testimonials: {
        Row: {
          id: string;
          student_name: string;
          role_company: string | null;
          quote: string;
          student_name_ar: string | null;
          role_company_ar: string | null;
          quote_ar: string | null;
          avatar_url: string | null;
          rating: number | null;
          is_published: boolean;
          display_order: number;
          course_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          student_name: string;
          role_company?: string | null;
          quote: string;
          student_name_ar?: string | null;
          role_company_ar?: string | null;
          quote_ar?: string | null;
          avatar_url?: string | null;
          rating?: number | null;
          is_published?: boolean;
          display_order?: number;
          course_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["testimonials"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "testimonials_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          }
        ];
      };
      website_settings: {
        Row: {
          key: string;
          value: Json;
          updated_at: string;
        };
        Insert: {
          key: string;
          value: Json;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["website_settings"]["Insert"]>;
        Relationships: [];
      };
      portfolio: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          image_url: string | null;
          project_url: string | null;
          category: string | null;
          title_ar: string | null;
          description_ar: string | null;
          category_ar: string | null;
          is_published: boolean;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          image_url?: string | null;
          project_url?: string | null;
          category?: string | null;
          title_ar?: string | null;
          description_ar?: string | null;
          category_ar?: string | null;
          is_published?: boolean;
          display_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["portfolio"]["Insert"]>;
        Relationships: [];
      };
      library_items: {
        Row: {
          id: string;
          slug: string;
          title: string;
          title_ar: string | null;
          description: string | null;
          description_ar: string | null;
          file_url: string;
          storage_path: string | null;
          file_name: string;
          file_size: number | null;
          page_count: number | null;
          cover_url: string | null;
          cover_storage_path: string | null;
          is_published: boolean;
          sort_order: number;
          download_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          title_ar?: string | null;
          description?: string | null;
          description_ar?: string | null;
          file_url: string;
          storage_path?: string | null;
          file_name: string;
          file_size?: number | null;
          page_count?: number | null;
          cover_url?: string | null;
          cover_storage_path?: string | null;
          is_published?: boolean;
          sort_order?: number;
          download_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["library_items"]["Insert"]>;
        Relationships: [];
      };
      contact_messages: {
        Row: {
          id: string;
          name: string;
          email: string;
          phone: string | null;
          subject: string | null;
          message: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          phone?: string | null;
          subject?: string | null;
          message: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["contact_messages"]["Insert"]>;
        Relationships: [];
      };
      // ---------- Reemora Lounge (migrations 0026+) ----------
      lounge_members: LoungeTable<LoungeMemberRow, "user_id" | "display_name">;
      lounge_membership_events: LoungeTable<LoungeMembershipEventRow, "user_id" | "action">;
      lounge_follows: LoungeTable<LoungeFollowRow, "follower_id" | "following_id">;
      lounge_posts: LoungeTable<LoungePostRow, "author_id" | "type" | "title" | "body">;
      lounge_comments: LoungeTable<LoungeCommentRow, "post_id" | "author_id" | "body">;
      lounge_post_likes: LoungeTable<LoungePostLikeRow, "post_id" | "user_id">;
      lounge_bookmarks: LoungeTable<LoungeBookmarkRow, "user_id" | "post_id">;
      lounge_chat_messages: LoungeTable<LoungeChatMessageRow, "author_id" | "body">;
      lounge_reports: LoungeTable<LoungeReportRow, "reporter_id" | "target_type" | "target_id" | "reason">;
      lounge_notifications: LoungeTable<LoungeNotificationRow, "user_id" | "type" | "title">;
      lounge_achievements: LoungeTable<LoungeAchievementRow, "code" | "name" | "description" | "criteria_type">;
      lounge_member_achievements: LoungeTable<LoungeMemberAchievementRow, "user_id" | "achievement_id">;
      lounge_points_rules: LoungeTable<LoungePointsRuleRow, "key" | "label" | "points">;
      lounge_points_ledger: LoungeTable<LoungePointsLedgerRow, "user_id" | "delta" | "reason" | "ref_type" | "ref_id">;
      lounge_challenges: LoungeTable<LoungeChallengeRow, "title" | "description">;
      lounge_challenge_entries: LoungeTable<LoungeChallengeEntryRow, "challenge_id" | "member_id" | "title" | "description" | "project_url">;
      lounge_challenge_votes: LoungeTable<LoungeChallengeVoteRow, "challenge_id" | "voter_id" | "entry_id">;
      lounge_challenge_awards: LoungeTable<LoungeChallengeAwardRow, "challenge_id" | "entry_id" | "member_id" | "place" | "badge_code">;
      lounge_audit_log: LoungeTable<LoungeAuditLogRow, "action" | "target_type">;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      library_record_download: {
        Args: { p_id: string };
        Returns: undefined;
      };
      lounge_access_signals: {
        Args: Record<string, never>;
        Returns: { user_id: string; has_access: boolean; recovery_sent_at: string | null }[];
      };
      decrement_seats: {
        Args: { p_schedule_id: string; p_seats: number };
        Returns: undefined;
      };
      adjust_seats_available: {
        Args: { p_schedule_id: string; p_delta: number };
        Returns: undefined;
      };
    } & LoungeFunctions;
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
