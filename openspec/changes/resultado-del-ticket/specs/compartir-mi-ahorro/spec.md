# Spec Delta

## MODIFIED Requirements

### Requirement: Sin juego
Ninguna parte de compartir el ahorro SHALL mostrar rachas, niveles, insignias, puntajes, cuenta regresiva, confeti ni mensajes que presionen ("no pierdas", "compartí ya"). La oferta SHALL decirse una sola vez por cierre de mes, y SHALL NOT aparecer al guardar un ticket.

#### Scenario: La oferta no insiste
- **GIVEN** la persona descartó la oferta del cierre de noviembre
- **WHEN** vuelve a abrir Tu mes
- **THEN** esa oferta no aparece otra vez

#### Scenario: Ticket con mucho ahorro
- **GIVEN** un ticket con $ 7.200 de ahorro
- **WHEN** la persona lo guarda
- **THEN** el resultado no ofrece compartir
