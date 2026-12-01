## MODIFIED Requirements

### Requirement: Aviso antes de la primera foto
Antes de mandar la primera foto, la página SHALL decir que la foto la lee Google Gemini en servidores de Estados Unidos, que Changuito no la guarda, que Google puede conservarla un tiempo limitado solo para detectar abusos, que los datos personales del ticket se descartan y que los gastos quedan solo en ese teléfono. SHALL NOT decir que la foto no se guarda "en ningún lado". El aviso SHALL aceptarse una vez por teléfono con un botón que diga que se acepta, y SHALL poder releerse desde la página.

#### Scenario: Primera foto
- **GIVEN** el usuario no aceptó el aviso
- **WHEN** toca "Sacar foto del ticket"
- **THEN** ve el aviso, que nombra a Google Gemini y a Estados Unidos, dice que Changuito no guarda la foto y que Google puede conservarla un tiempo para detectar abusos, y la foto se manda solo después de tocar "Acepto y saco la foto"

#### Scenario: Fotos siguientes
- **GIVEN** el usuario ya aceptó el aviso en ese teléfono
- **WHEN** toca "Sacar foto del ticket"
- **THEN** pasa directo a la cámara o a elegir la foto
