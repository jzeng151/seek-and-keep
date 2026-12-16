export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      contacts: {
        Row: {
          email: string
          id: string
          job_id: string
          name: string
          position: number
          role: string
          user_id: string
        }
        Insert: {
          email?: string
          id?: string
          job_id: string
          name: string
          position?: number
          role?: string
          user_id?: string
        }
        Update: {
          email?: string
          id?: string
          job_id?: string
          name?: string
          position?: number
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          file_name: string | null
          file_path: string | null
          id: string
          name: string
          role: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          file_name?: string | null
          file_path?: string | null
          id?: string
          name: string
          role?: string
          type: string
          user_id?: string
        }
        Update: {
          created_at?: string
          file_name?: string | null
          file_path?: string | null
          id?: string
          name?: string
          role?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      experiences: {
        Row: {
          bullets: Json
          created_at: string
          details: string
          id: string
          revision: number
          title: string
          user_id: string
        }
        Insert: {
          bullets: Json
          created_at?: string
          details?: string
          id?: string
          revision?: number
          title: string
          user_id?: string
        }
        Update: {
          bullets?: Json
          created_at?: string
          details?: string
          id?: string
          revision?: number
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      follow_ups: {
        Row: {
          action: string
          channel: string
          detail: string
          due_at: string
          id: string
          job_id: string
          timing: string
          user_id: string
        }
        Insert: {
          action: string
          channel: string
          detail?: string
          due_at: string
          id?: string
          job_id: string
          timing?: string
          user_id?: string
        }
        Update: {
          action?: string
          channel?: string
          detail?: string
          due_at?: string
          id?: string
          job_id?: string
          timing?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          company: string
          cover_id: string | null
          created_at: string
          id: string
          jd: string | null
          location: string
          next_label: string | null
          next_urgency: string | null
          notify_email: boolean
          notify_text: boolean
          resume_id: string | null
          role: string
          salary: string
          status: Database["public"]["Enums"]["job_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          company: string
          cover_id?: string | null
          created_at?: string
          id?: string
          jd?: string | null
          location?: string
          next_label?: string | null
          next_urgency?: string | null
          notify_email?: boolean
          notify_text?: boolean
          resume_id?: string | null
          role?: string
          salary?: string
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          user_id?: string
        }
        Update: {
          company?: string
          cover_id?: string | null
          created_at?: string
          id?: string
          jd?: string | null
          location?: string
          next_label?: string | null
          next_urgency?: string | null
          notify_email?: boolean
          notify_text?: boolean
          resume_id?: string | null
          role?: string
          salary?: string
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_cover_id_fkey"
            columns: ["cover_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_settings: {
        Row: {
          email: boolean
          text: boolean
          timing: string
          user_id: string
        }
        Insert: {
          email?: boolean
          text?: boolean
          timing?: string
          user_id?: string
        }
        Update: {
          email?: boolean
          text?: boolean
          timing?: string
          user_id?: string
        }
        Relationships: []
      }
      resume_selections: {
        Row: {
          created_at: string
          id: string
          job_id: string
          revision: number
          sections: Json
          submitted: boolean
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          job_id: string
          revision: number
          sections: Json
          submitted?: boolean
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          job_id?: string
          revision?: number
          sections?: Json
          submitted?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resume_selections_job_id_user_id_fkey"
            columns: ["job_id", "user_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      job_status:
        | "Saved"
        | "Applied"
        | "Phone screen"
        | "Interview"
        | "Offer"
        | "Accepted"
        | "Rejected"
        | "Ghosted"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      job_status: [
        "Saved",
        "Applied",
        "Phone screen",
        "Interview",
        "Offer",
        "Accepted",
        "Rejected",
        "Ghosted",
      ],
    },
  },
} as const

