import { Card, Col, Row } from 'react-bootstrap'
import { useAuth } from '../hooks/useAuth'

function ProfilePage() {
  const { user, status } = useAuth()

  return (
    <section className="py-4">
      <h1 className="h3 mb-4">Mi perfil</h1>

      <Row className="g-4">
        <Col xs={12} lg={6}>
          <Card className="h-100 shadow-sm">
            <Card.Body>
              <h2 className="h5">Identidad</h2>
              {status === 'authenticated' && user ? (
                <>
                  <p className="mb-1">
                    <strong>Usuario:</strong> {user.username}
                  </p>
                  <p className="mb-0">
                    <strong>Rol:</strong> {user.rol}
                  </p>
                </>
              ) : (
                <p className="mb-0 text-muted">
                  No hay sesion activa. Inicia sesion para ver tu identidad.
                </p>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </section>
  )
}

export default ProfilePage