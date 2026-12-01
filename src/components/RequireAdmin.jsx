import RequireRole from './RequireRole'

export default function RequireAdmin({ children }) {
  return <RequireRole allowed={['ADMIN']}>{children}</RequireRole>
}
