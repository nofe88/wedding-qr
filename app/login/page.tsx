import { body, display } from '@/lib/fonts'
import LoginForm from './LoginForm'

export default function LoginPage() {
  return (
    <div className={`${display.variable} ${body.variable}`}>
      <LoginForm />
    </div>
  )
}
