export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type LinkSourceDb =
  | "官方招生章程"
  | "重庆志愿填报辅助系统"
  | "阳光高考"
  | "学校官网"
  | "就业质量报告"
  | "B站"
  | "小红书"
  | "知乎"
  | "其他";

export type EntityTypeDb = "city" | "major" | "role_model" | "volunteer_option";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; display_name: string | null; role: string; created_at: string; updated_at: string };
        Insert: { id: string; display_name?: string | null; role?: string; created_at?: string; updated_at?: string };
        Update: { display_name?: string | null; role?: string; updated_at?: string };
        Relationships: [];
      };
      cities: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          reason: string | null;
          concerns: string | null;
          representative_universities: string | null;
          interest_score: number;
          tags: string[];
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          reason?: string | null;
          concerns?: string | null;
          representative_universities?: string | null;
          interest_score?: number;
          tags?: string[];
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          reason?: string | null;
          concerns?: string | null;
          representative_universities?: string | null;
          interest_score?: number;
          tags?: string[];
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      majors: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          category: string | null;
          description: string | null;
          core_courses: string | null;
          suitable_for: string | null;
          unsuitable_for: string | null;
          career_paths: string | null;
          postgraduate_advice: string | null;
          math_pressure: string | null;
          interest_score: number;
          risk_notes: string | null;
          tags: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          category?: string | null;
          description?: string | null;
          core_courses?: string | null;
          suitable_for?: string | null;
          unsuitable_for?: string | null;
          career_paths?: string | null;
          postgraduate_advice?: string | null;
          math_pressure?: string | null;
          interest_score?: number;
          risk_notes?: string | null;
          tags?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          category?: string | null;
          description?: string | null;
          core_courses?: string | null;
          suitable_for?: string | null;
          unsuitable_for?: string | null;
          career_paths?: string | null;
          postgraduate_advice?: string | null;
          math_pressure?: string | null;
          interest_score?: number;
          risk_notes?: string | null;
          tags?: string[];
          updated_at?: string;
        };
        Relationships: [];
      };
      role_models: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          reason: string | null;
          required_abilities: string | null;
          related_majors: string | null;
          education_requirement: string | null;
          difficulty: string | null;
          willingness_score: number;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          reason?: string | null;
          required_abilities?: string | null;
          related_majors?: string | null;
          education_requirement?: string | null;
          difficulty?: string | null;
          willingness_score?: number;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          reason?: string | null;
          required_abilities?: string | null;
          related_majors?: string | null;
          education_requirement?: string | null;
          difficulty?: string | null;
          willingness_score?: number;
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      volunteer_options: {
        Row: {
          id: string;
          user_id: string;
          university: string;
          major: string;
          city: string | null;
          university_level: string | null;
          min_score_2023: number | null;
          min_rank_2023: number | null;
          min_score_2024: number | null;
          min_rank_2024: number | null;
          min_score_2025: number | null;
          min_rank_2025: number | null;
          plan_2026: number | null;
          tuition: string | null;
          campus: string | null;
          admission_rules_url: string | null;
          preference_score: number;
          risk_label: "冲" | "稳" | "保" | "垫" | "未分类";
          willing_to_accept: "愿意" | "勉强接受" | "不愿意";
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          university: string;
          major: string;
          city?: string | null;
          university_level?: string | null;
          min_score_2023?: number | null;
          min_rank_2023?: number | null;
          min_score_2024?: number | null;
          min_rank_2024?: number | null;
          min_score_2025?: number | null;
          min_rank_2025?: number | null;
          plan_2026?: number | null;
          tuition?: string | null;
          campus?: string | null;
          admission_rules_url?: string | null;
          preference_score?: number;
          risk_label?: "冲" | "稳" | "保" | "垫" | "未分类";
          willing_to_accept?: "愿意" | "勉强接受" | "不愿意";
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          university?: string;
          major?: string;
          city?: string | null;
          university_level?: string | null;
          min_score_2023?: number | null;
          min_rank_2023?: number | null;
          min_score_2024?: number | null;
          min_rank_2024?: number | null;
          min_score_2025?: number | null;
          min_rank_2025?: number | null;
          plan_2026?: number | null;
          tuition?: string | null;
          campus?: string | null;
          admission_rules_url?: string | null;
          preference_score?: number;
          risk_label?: "冲" | "稳" | "保" | "垫" | "未分类";
          willing_to_accept?: "愿意" | "勉强接受" | "不愿意";
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      links: {
        Row: {
          id: string;
          user_id: string;
          entity_type: EntityTypeDb;
          entity_id: string;
          title: string;
          url: string;
          source_type: LinkSourceDb;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          entity_type: EntityTypeDb;
          entity_id: string;
          title: string;
          url: string;
          source_type?: LinkSourceDb;
          notes?: string | null;
          created_at?: string;
        };
        Update: { title?: string; url?: string; source_type?: LinkSourceDb; notes?: string | null };
        Relationships: [];
      };
      attachments: {
        Row: {
          id: string;
          user_id: string;
          entity_type: EntityTypeDb;
          entity_id: string;
          file_name: string;
          file_path: string;
          public_url: string | null;
          mime_type: string;
          size_bytes: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          entity_type: EntityTypeDb;
          entity_id: string;
          file_name: string;
          file_path: string;
          public_url?: string | null;
          mime_type: string;
          size_bytes: number;
          created_at?: string;
        };
        Update: { file_name?: string; public_url?: string | null };
        Relationships: [];
      };
      share_reports: {
        Row: {
          id: string;
          user_id: string;
          share_token: string;
          title: string;
          is_active: boolean;
          created_at: string;
          expires_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          share_token: string;
          title: string;
          is_active?: boolean;
          created_at?: string;
          expires_at?: string | null;
        };
        Update: { title?: string; is_active?: boolean; expires_at?: string | null };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_shared_report: {
        Args: { token: string };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
