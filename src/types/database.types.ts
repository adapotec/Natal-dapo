export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      beneficiarios: {
        Row: {
          codigo_legado: string | null
          contato: string | null
          contato_secundario: string | null
          created_at: string
          edicao_id: string
          email: string | null
          endereco: string | null
          favorito: boolean
          id: string
          nome_conjuge: string | null
          nome_responsavel: string
          observacao: string | null
          participacoes_anteriores: string | null
          pendencias_validacao: string | null
          referencia_contato: string | null
          regiao: string | null
          status_contato: string
          ultimo_contato_em: string | null
          ultimo_contato_por: string | null
        }
        ComputedFields: never
        Insert: {
          codigo_legado?: string | null
          contato?: string | null
          contato_secundario?: string | null
          created_at?: string
          edicao_id: string
          email?: string | null
          endereco?: string | null
          favorito?: boolean
          id?: string
          nome_conjuge?: string | null
          nome_responsavel: string
          observacao?: string | null
          participacoes_anteriores?: string | null
          pendencias_validacao?: string | null
          referencia_contato?: string | null
          regiao?: string | null
          status_contato?: string
          ultimo_contato_em?: string | null
          ultimo_contato_por?: string | null
        }
        Update: {
          codigo_legado?: string | null
          contato?: string | null
          contato_secundario?: string | null
          created_at?: string
          edicao_id?: string
          email?: string | null
          endereco?: string | null
          favorito?: boolean
          id?: string
          nome_conjuge?: string | null
          nome_responsavel?: string
          observacao?: string | null
          participacoes_anteriores?: string | null
          pendencias_validacao?: string | null
          referencia_contato?: string | null
          regiao?: string | null
          status_contato?: string
          ultimo_contato_em?: string | null
          ultimo_contato_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "beneficiarios_edicao_id_fkey"
            columns: ["edicao_id"]
            isOneToOne: false
            referencedRelation: "edicoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beneficiarios_ultimo_contato_por_fkey"
            columns: ["ultimo_contato_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      criancas: {
        Row: {
          beneficiario_id: string
          codigo_legado: string | null
          created_at: string
          faixa_etaria: string | null
          genero: string | null
          id: string
          idade: number | null
          necessidade_especial: string | null
          nome: string
          observacao: string | null
        }
        ComputedFields: never
        Insert: {
          beneficiario_id: string
          codigo_legado?: string | null
          created_at?: string
          faixa_etaria?: string | null
          genero?: string | null
          id?: string
          idade?: number | null
          necessidade_especial?: string | null
          nome: string
          observacao?: string | null
        }
        Update: {
          beneficiario_id?: string
          codigo_legado?: string | null
          created_at?: string
          faixa_etaria?: string | null
          genero?: string | null
          id?: string
          idade?: number | null
          necessidade_especial?: string | null
          nome?: string
          observacao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "criancas_beneficiario_id_fkey"
            columns: ["beneficiario_id"]
            isOneToOne: false
            referencedRelation: "beneficiarios"
            referencedColumns: ["id"]
          },
        ]
      }
      edicoes: {
        Row: {
          ano: number
          created_at: string
          data_evento: string | null
          horario_retirada: string | null
          id: string
          is_historico_importado: boolean
          local_retirada: string | null
          resumo_historico: Json | null
          status: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          created_at?: string
          data_evento?: string | null
          horario_retirada?: string | null
          id?: string
          is_historico_importado?: boolean
          local_retirada?: string | null
          resumo_historico?: Json | null
          status: string
          titulo: string
        }
        Update: {
          ano?: number
          created_at?: string
          data_evento?: string | null
          horario_retirada?: string | null
          id?: string
          is_historico_importado?: boolean
          local_retirada?: string | null
          resumo_historico?: Json | null
          status?: string
          titulo?: string
        }
        Relationships: []
      }
      estoque_brinquedos: {
        Row: {
          created_at: string
          created_by: string | null
          edicao_id: string
          faixa_etaria: string
          genero: string
          id: string
          origem: string
          quantidade: number
          tipo_movimento: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          edicao_id: string
          faixa_etaria: string
          genero: string
          id?: string
          origem: string
          quantidade: number
          tipo_movimento?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          edicao_id?: string
          faixa_etaria?: string
          genero?: string
          id?: string
          origem?: string
          quantidade?: number
          tipo_movimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "estoque_brinquedos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_brinquedos_edicao_id_fkey"
            columns: ["edicao_id"]
            isOneToOne: false
            referencedRelation: "edicoes"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_cestas: {
        Row: {
          created_at: string
          created_by: string | null
          edicao_id: string
          id: string
          origem: string
          quantidade: number
          tipo_movimento: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          edicao_id: string
          id?: string
          origem: string
          quantidade: number
          tipo_movimento?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          edicao_id?: string
          id?: string
          origem?: string
          quantidade?: number
          tipo_movimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "estoque_cestas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_cestas_edicao_id_fkey"
            columns: ["edicao_id"]
            isOneToOne: false
            referencedRelation: "edicoes"
            referencedColumns: ["id"]
          },
        ]
      }
      lista_espera: {
        Row: {
          beneficiario_id: string
          convertida_em: string | null
          created_at: string
          created_by: string | null
          crianca_id: string | null
          edicao_id: string
          faixa_etaria_esperada: string | null
          genero_esperado: string | null
          id: string
          observacao: string | null
          prioridade: boolean
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          beneficiario_id: string
          convertida_em?: string | null
          created_at?: string
          created_by?: string | null
          crianca_id?: string | null
          edicao_id: string
          faixa_etaria_esperada?: string | null
          genero_esperado?: string | null
          id?: string
          observacao?: string | null
          prioridade?: boolean
          status?: string
          tipo: string
        }
        Update: {
          beneficiario_id?: string
          convertida_em?: string | null
          created_at?: string
          created_by?: string | null
          crianca_id?: string | null
          edicao_id?: string
          faixa_etaria_esperada?: string | null
          genero_esperado?: string | null
          id?: string
          observacao?: string | null
          prioridade?: boolean
          status?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "lista_espera_beneficiario_id_fkey"
            columns: ["beneficiario_id"]
            isOneToOne: false
            referencedRelation: "beneficiarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lista_espera_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lista_espera_crianca_id_fkey"
            columns: ["crianca_id"]
            isOneToOne: false
            referencedRelation: "criancas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lista_espera_edicao_id_fkey"
            columns: ["edicao_id"]
            isOneToOne: false
            referencedRelation: "edicoes"
            referencedColumns: ["id"]
          },
        ]
      }
      logs_movimentacoes: {
        Row: {
          acao: string
          ator_id: string | null
          ator_nome: string
          beneficiario_id: string | null
          categoria: string
          created_at: string
          descricao: string | null
          edicao_id: string
          entidade_id: string | null
          entidade_tipo: string
          id: string
          metadados: NonNullable<Json>
          titulo: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          ator_id?: string | null
          ator_nome?: string
          beneficiario_id?: string | null
          categoria: string
          created_at?: string
          descricao?: string | null
          edicao_id: string
          entidade_id?: string | null
          entidade_tipo: string
          id?: string
          metadados?: NonNullable<Json>
          titulo: string
        }
        Update: {
          acao?: string
          ator_id?: string | null
          ator_nome?: string
          beneficiario_id?: string | null
          categoria?: string
          created_at?: string
          descricao?: string | null
          edicao_id?: string
          entidade_id?: string | null
          entidade_tipo?: string
          id?: string
          metadados?: NonNullable<Json>
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "logs_movimentacoes_ator_id_fkey"
            columns: ["ator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "logs_movimentacoes_edicao_id_fkey"
            columns: ["edicao_id"]
            isOneToOne: false
            referencedRelation: "edicoes"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_resumo_edicoes: {
        Row: {
          ano: number
          brinquedos_arrecadados: number
          brinquedos_entregues: number
          cestas_arrecadadas: number
          cestas_entregues: number
          criancas_atendidas: number
          edicao_id: string
          familias_atendidas: number
          is_historico_importado: boolean
          resumo_historico: Json | null
          status: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          brinquedos_arrecadados?: number
          brinquedos_entregues?: number
          cestas_arrecadadas?: number
          cestas_entregues?: number
          criancas_atendidas?: number
          edicao_id: string
          familias_atendidas?: number
          is_historico_importado?: boolean
          resumo_historico?: Json | null
          status: string
          titulo: string
          updated_at?: string
        }
        Update: {
          ano?: number
          brinquedos_arrecadados?: number
          brinquedos_entregues?: number
          cestas_arrecadadas?: number
          cestas_entregues?: number
          criancas_atendidas?: number
          edicao_id?: string
          familias_atendidas?: number
          is_historico_importado?: boolean
          resumo_historico?: Json | null
          status?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_resumo_edicoes_edicao_id_fkey"
            columns: ["edicao_id"]
            isOneToOne: true
            referencedRelation: "edicoes"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          role: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id: string
          nome: string
          role?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          role?: string
        }
        Relationships: []
      }
      senhas: {
        Row: {
          beneficiario_id: string
          cancelada_em: string | null
          cancelada_por: string | null
          crianca_id: string | null
          edicao_id: string
          entregue_em: string | null
          entregue_por: string | null
          faixa_etaria_estoque: string | null
          genero_estoque: string | null
          id: string
          motivo_cancelamento: string | null
          numero_senha: string
          observacao_entrega: string | null
          senha_perdida: boolean
          status: string
          tipo: string
          vinculada_em: string
          vinculada_por: string | null
        }
        ComputedFields: never
        Insert: {
          beneficiario_id: string
          cancelada_em?: string | null
          cancelada_por?: string | null
          crianca_id?: string | null
          edicao_id: string
          entregue_em?: string | null
          entregue_por?: string | null
          faixa_etaria_estoque?: string | null
          genero_estoque?: string | null
          id?: string
          motivo_cancelamento?: string | null
          numero_senha: string
          observacao_entrega?: string | null
          senha_perdida?: boolean
          status?: string
          tipo: string
          vinculada_em?: string
          vinculada_por?: string | null
        }
        Update: {
          beneficiario_id?: string
          cancelada_em?: string | null
          cancelada_por?: string | null
          crianca_id?: string | null
          edicao_id?: string
          entregue_em?: string | null
          entregue_por?: string | null
          faixa_etaria_estoque?: string | null
          genero_estoque?: string | null
          id?: string
          motivo_cancelamento?: string | null
          numero_senha?: string
          observacao_entrega?: string | null
          senha_perdida?: boolean
          status?: string
          tipo?: string
          vinculada_em?: string
          vinculada_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "senhas_beneficiario_id_fkey"
            columns: ["beneficiario_id"]
            isOneToOne: false
            referencedRelation: "beneficiarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senhas_cancelada_por_fkey"
            columns: ["cancelada_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senhas_crianca_id_fkey"
            columns: ["crianca_id"]
            isOneToOne: false
            referencedRelation: "criancas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senhas_edicao_id_fkey"
            columns: ["edicao_id"]
            isOneToOne: false
            referencedRelation: "edicoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senhas_entregue_por_fkey"
            columns: ["entregue_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senhas_vinculada_por_fkey"
            columns: ["vinculada_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      templates_whatsapp: {
        Row: {
          ativo: boolean
          created_at: string
          edicao_id: string | null
          id: string
          mensagem: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          edicao_id?: string | null
          id?: string
          mensagem: string
          titulo: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          edicao_id?: string | null
          id?: string
          mensagem?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "templates_whatsapp_edicao_id_fkey"
            columns: ["edicao_id"]
            isOneToOne: false
            referencedRelation: "edicoes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancelar_senha: {
        Args: { p_motivo: string; p_senha_id: string }
        Returns: {
          beneficiario_id: string
          cancelada_em: string | null
          cancelada_por: string | null
          crianca_id: string | null
          edicao_id: string
          entregue_em: string | null
          entregue_por: string | null
          faixa_etaria_estoque: string | null
          genero_estoque: string | null
          id: string
          motivo_cancelamento: string | null
          numero_senha: string
          observacao_entrega: string | null
          senha_perdida: boolean
          status: string
          tipo: string
          vinculada_em: string
          vinculada_por: string | null
        }
        SetofOptions: {
          from: "*"
          to: "senhas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      confirmar_entrega_senhas: {
        Args: {
          p_observacao?: string
          p_senha_ids: string[]
          p_senha_perdida?: boolean
        }
        Returns: Json
      }
      excluir_beneficiario: {
        Args: { p_beneficiario_id: string }
        Returns: Json
      }
      excluir_crianca: { Args: { p_crianca_id: string }; Returns: Json }
      get_saldo_estoque: { Args: { p_edicao_id: string }; Returns: Json }
      reservar_chamamento_whatsapp: {
        Args: { p_beneficiario_id: string }
        Returns: Json
      }
      vincular_senha_brinquedo: {
        Args: {
          p_beneficiario_id: string
          p_crianca_id: string
          p_edicao_id: string
          p_faixa_etaria_estoque?: string
          p_genero_estoque?: string
          p_numero_senha: string
        }
        Returns: {
          beneficiario_id: string
          cancelada_em: string | null
          cancelada_por: string | null
          crianca_id: string | null
          edicao_id: string
          entregue_em: string | null
          entregue_por: string | null
          faixa_etaria_estoque: string | null
          genero_estoque: string | null
          id: string
          motivo_cancelamento: string | null
          numero_senha: string
          observacao_entrega: string | null
          senha_perdida: boolean
          status: string
          tipo: string
          vinculada_em: string
          vinculada_por: string | null
        }
        SetofOptions: {
          from: "*"
          to: "senhas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      vincular_senha_cesta: {
        Args: {
          p_beneficiario_id: string
          p_edicao_id: string
          p_numero_senha: string
          p_permitir_cesta_extra?: boolean
        }
        Returns: {
          beneficiario_id: string
          cancelada_em: string | null
          cancelada_por: string | null
          crianca_id: string | null
          edicao_id: string
          entregue_em: string | null
          entregue_por: string | null
          faixa_etaria_estoque: string | null
          genero_estoque: string | null
          id: string
          motivo_cancelamento: string | null
          numero_senha: string
          observacao_entrega: string | null
          senha_perdida: boolean
          status: string
          tipo: string
          vinculada_em: string
          vinculada_por: string | null
        }
        SetofOptions: {
          from: "*"
          to: "senhas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
