'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Bus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/lib/auth-context'

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true'

const schema = z.object({
  email: z.string().min(1, 'Requerido').email('Email inv\u00e1lido'),
  password: z.string().min(1, 'Requerido'),
})

type FormData = z.infer<typeof schema>

function getLoginErrorMessage(error: unknown) {
  if (!(error instanceof Error)) {
    return 'No se pudo iniciar sesi\u00f3n. Intenta nuevamente.'
  }

  const message = error.message.trim()
  if (!message) {
    return 'No se pudo iniciar sesi\u00f3n. Intenta nuevamente.'
  }

  const normalized = message.toLowerCase()
  if (
    normalized.includes('failed to fetch') ||
    normalized.includes('fetch') ||
    normalized.includes('load failed') ||
    normalized.includes('networkerror') ||
    normalized.includes('network request failed')
  ) {
    return 'No se pudo conectar con la API local. Verifica que el backend est\u00e9 corriendo y que NEXT_PUBLIC_API_URL apunte a esa API.'
  }

  return message
}

export default function LoginPage() {
  const { login } = useAuth()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setError(null)

    try {
      await login(data.email, data.password)
      router.push('/dashboard')
    } catch (error) {
      setError(getLoginErrorMessage(error))
    }
  }

  return (
    <div className="w-full max-w-sm">
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xl">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600">
            <Bus className="text-white" size={24} />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-bold text-zinc-900">FleetOps</h1>
            <p className="text-sm text-zinc-500">{'Gesti\u00f3n de Flota Urbana'}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {DEMO_MODE && (
            <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3">
              <p className="text-sm text-blue-700">
                Modo demo activo. Puedes ingresar con cualquier contraseña y, si el correo no existe en demo,
                entrarás como administrador.
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email">{'Correo electr\u00f3nico'}</Label>
            <Input
              id="email"
              type="email"
              placeholder="usuario@fleetops.com"
              autoComplete="email"
              {...register('email')}
            />
            {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">{'Contrase\u00f1a'}</Label>
            <Input
              id="password"
              type="password"
              placeholder="********"
              autoComplete="current-password"
              {...register('password')}
            />
            {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
          </div>

          {error && (
            <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {'Ingresando...'}
              </>
            ) : (
              'Ingresar'
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}
