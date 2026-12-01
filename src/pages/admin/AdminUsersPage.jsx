import { useEffect, useState } from 'react'
import { Table } from 'react-bootstrap'
import { getUsers } from '../../services/userService.js'

function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadUsers() {
      setStatus('loading')
      setError('')

      try {
        const data = await getUsers()
        if (active) {
          setUsers(Array.isArray(data) ? data : [])
          setStatus('success')
        }
      } catch (err) {
        if (active) {
          setError(err && err.message ? err.message : 'No se pudo cargar la lista.')
          setStatus('error')
        }
      }
    }

    loadUsers()

    return () => {
      active = false
    }
  }, [])

  if (status === 'loading') {
    return <p>Cargando usuarios...</p>
  }

  if (status === 'error') {
    return <p className="text-danger">{error}</p>
  }

  if (users.length === 0) {
    return <p>No hay usuarios para mostrar.</p>
  }

  return (
    <section className="py-4">
      <h1 className="h3 mb-4">Usuarios (solo lectura)</h1>

      <Table striped bordered hover responsive>
        <thead>
          <tr>
            <th>Usuario</th>
            <th>Rol</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id ?? user.username}>
              <td>{user.username}</td>
              <td>{user.rol}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </section>
  )
}

export default AdminUsersPage