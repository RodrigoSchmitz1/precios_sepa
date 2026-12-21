# Spec Delta

## ADDED Requirements

### Requirement: Compartir desde el resultado del ticket
Cuando el ahorro del ticket recién guardado llega al mínimo para compartir, el resumen SHALL ofrecer, en una línea aparte, compartir el ahorro del mes como imagen (capability `compartir-mi-ahorro`), con "Ahora no". La imagen SHALL mostrar el total del mes que ya incluye ese ticket. Con menos del mínimo, el resumen SHALL no ofrecerlo. El ticket SHALL guardarse igual si la persona no comparte.

#### Scenario: Ticket con mucho ahorro
- **GIVEN** un ticket con $ 7.200 de ahorro y un mes que suma $ 38.400 con ese ticket
- **WHEN** la persona lo guarda
- **THEN** lee la oferta de compartir y, al tocarla, la imagen dice $ 38.400

#### Scenario: Ticket con poco ahorro
- **GIVEN** un ticket con $ 900 de ahorro
- **WHEN** la persona lo guarda
- **THEN** el resumen no ofrece compartir

#### Scenario: Ahora no
- **WHEN** la persona toca "Ahora no" en el resumen de un ticket
- **THEN** la oferta de ese ticket desaparece y no vuelve
