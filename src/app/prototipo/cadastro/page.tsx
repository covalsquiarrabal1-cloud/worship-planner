'use client'

import { User, Mail, Phone, Users, Guitar, Save } from 'lucide-react'
import { Card, PageTitle, PrimaryButton, IconInput, IconSelect, ExportButton, C } from '../_ui'

export default function CadastroPrototipo() {
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <PageTitle eyebrow="Cadastro" title="Novo membro" subtitle="Inclua um novo membro na sua equipe de ministério." />
        <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-[40%_40%_20%_20%] min-[380px]:flex" style={{ background: 'rgba(94,230,192,.08)', color: C.mint }}>
          <Users className="h-14 w-14" strokeWidth={1.3} />
        </div>
      </div>

      <Card className="flex flex-col gap-5 p-5">
        <Field label="Nome completo"><IconInput icon={<User className="h-5 w-5" />} placeholder="Digite o nome completo" /></Field>
        <Field label="E-mail"><IconInput icon={<Mail className="h-5 w-5" />} placeholder="Digite o seu e-mail" type="email" /></Field>
        <Field label="Telefone"><IconInput icon={<Phone className="h-5 w-5" />} placeholder="(00) 00000-0000" type="tel" /></Field>
        <Field label="Ministério"><IconSelect icon={<Users className="h-5 w-5" />} placeholder="Selecione o ministério" options={['Louvor', 'Som', 'Projeção', 'Conexão']} /></Field>
        <Field label="Função"><IconSelect icon={<Guitar className="h-5 w-5" />} placeholder="Selecione a função" options={['Vocal', 'Guitarra', 'Baixo', 'Bateria', 'Teclado']} /></Field>
        <div className="pt-2"><PrimaryButton><Save className="h-5 w-5" /> Salvar cadastro</PrimaryButton></div>
      </Card>
    </>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-base font-semibold">{label}</span>
      {children}
    </label>
  )
}
