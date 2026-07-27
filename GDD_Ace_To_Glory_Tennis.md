# Ace to Glory — Game Design Document

**Versión:** 2.0.0  
**Estado:** MVP jugable implementado  
**Fecha:** 27 de julio de 2026  
**Plataforma:** Web mobile-first / PWA offline  
**Género:** Simulador de carrera ATP y estrategia narrativa

---

## 1. Visión

*Ace to Glory* pone al jugador al frente de una carrera de tenis profesional: empieza fuera de la élite, elige cómo prepararse, decide qué torneos jugar y utiliza una táctica en momentos de máxima presión. El objetivo no es pulsar rápido, sino administrar una carrera sostenible hasta alcanzar el mejor ranking posible.

La experiencia está diseñada para sesiones breves, con consecuencias visibles: un entrenamiento eleva el nivel pero consume físico; un patrocinio desbloquea presupuesto a cambio de confianza y reputación; una mala planificación puede acabar en lesión, semanas sin competir y puntos ATP que expiran.

### Pilares

1. **Decisiones con coste real.** Cada elección modifica recursos, estado físico, confianza, acceso a torneos o probabilidad de ganar.
2. **Tenis reconocible, no una hoja de cálculo opaca.** Calendario, superficies, cuadro eliminatorio, puntos ATP, defensas y ranking se muestran de forma entendible.
3. **Carrera persistente.** La partida se guarda localmente y puede retomarse tras cerrar la aplicación.
4. **Final compartible.** El archivo de carrera se puede descargar como carta SVG o compartir desde el dispositivo.

---

## 2. Bucle de juego

```text
Inicio / partida guardada
        ↓
Preparación (una decisión por bloque)
        ↓
Calendario (torneo disponible o descanso)
        ↓
Táctica de torneo (saque y volea / fondo / dejada)
        ↓
Simulación del cuadro por rondas
        ↓
Premios + puntos ATP + ranking + fatiga
        ↓
Avance de semana, staff, lesiones y defensas de puntos
        ↓
Siguiente bloque / recuperación / retirada
```

Un torneo avanza dos semanas; Wimbledon avanza tres. Descansar avanza una semana. La carrera termina por retiro voluntario, a los 38 años o al superar 20 temporadas.

---

## 3. Estado de la carrera

Todos los atributos se limitan a **0–100**; dinero y puntos ATP nunca pueden ser negativos.

| Grupo | Métrica | Inicio | Uso |
|---|---:|---:|---|
| Técnica | Potencia | 45 | Pesa más en hard y hierba; mejora con bloque físico. |
| Técnica | Consistencia | 43 | Pesa más en tierra y táctica de fondo. |
| Técnica | Servicio | 42 | Pesa más en hierba y saque/volea. |
| Técnica | Mentalidad | 44 | Protege la actuación bajo presión. |
| Dinámica | Físico | 86 | Baja por entrenar y disputar partidos. |
| Dinámica | Confianza | 52 | Sube por victorias y baja por derrotas/decisiones. |
| Recurso | Presupuesto | $6.000 | Paga viajes, recuperación y staff. |
| Recurso | Reputación | 48 | Puede abrir accesos excepcionales a torneos. |
| ATP | Puntos / ranking | 120 / variable | Se recalculan tras eventos y cada semana. |

### Físico y lesiones

El riesgo semanal se calcula como:

```text
riesgo = max(0, (78 - físico) / 1,2)
```

Cuando el sorteo de riesgo se activa, el jugador sufre una sobrecarga (dos semanas) o una rotura muscular (cuatro semanas con físico muy bajo). Si el físico llega a cero, se fuerza una baja de tres semanas por agotamiento extremo. Durante una baja no se puede competir; el fisioterapeuta acelera la recuperación.

### Decisiones de preparación

| Decisión | Efecto base |
|---|---|
| Bloque de potencia | +7 potencia, −20 físico. Con entrenador: +9 potencia. |
| Recuperación dirigida | −$1.500, +25 físico. Con fisioterapeuta: +30 físico. |
| Patrocinio polémico | +$12.000, −15 confianza, −10 reputación. |
| Contratar staff | Requiere poder pagar el primer mes; el salario se cobra cada cuatro semanas. |

---

## 4. Economía y staff

El presupuesto es caja disponible, no una deuda. No se puede entrar a un torneo ni contratar un profesional sin fondos suficientes. Si el coste mensual no se puede pagar, se disuelve todo el equipo y la carrera continúa sin staff.

| Profesional | Coste mensual | Efecto implementado |
|---|---:|---|
| Entrenador élite | $5.000 | Aumenta la ganancia del bloque de potencia de +7 a +9. |
| Fisioterapeuta TOP | $3.500 | Mejora descanso, recuperación dirigida y recuperación de lesión. |
| Psicólogo deportivo | $2.500 | Reduce la pérdida de confianza al perder un partido. |

Los premios se abonan por ronda alcanzada. El coste de cada torneo representa viaje, alojamiento y preparación, no una cuota oficial ATP.

---

## 5. Calendario, acceso y torneos

El calendario no permite jugar cualquier torneo en cualquier semana. ITF está disponible todo el año; Challenger, ATP 250, Roma y Wimbledon aparecen en sus ventanas de temporada. El acceso exige ranking dentro del corte o reputación de 75+; también exige presupuesto suficiente y no estar lesionado.

| Torneo | Superficie | Ventana | Corte | Coste | Campeón |
|---|---|---|---:|---:|---:|
| ITF M15 Valencia | Tierra | Todo el año | #900 | $650 | 15 ATP / $2.200 |
| Challenger de Madrid 75 | Hard | Sem. 3–14 y 32–50 | #430 | $1.800 | 75 ATP / $11.200 |
| ATP 250 Estoril | Tierra | Sem. 8–17 y 30–44 | #170 | $4.000 | 250 ATP / $105.000 |
| Masters 1000 Roma | Tierra | Sem. 18–22 | #90 | $8.000 | 1.000 ATP / $1.020.000 |
| Wimbledon | Hierba | Sem. 23–28 | #128 | $12.000 | 2.000 ATP / $3.800.000 |

Los valores son una simplificación de diseño para ritmo de juego. La tabla de puntos por ronda conserva las progresiones clave de cada categoría (por ejemplo, Challenger 75: 4 / 8 / 16 / 30 / 50 / 75; ATP 250: 12 / 25 / 50 / 100 / 165 / 250).

---

## 6. Motor de partidos

### 6.1 Simulación de cuadro

Cada torneo se simula ronda por ronda. El rival gana dificultad a medida que avanza el cuadro; cada victoria suma al registro W/L, consume físico y puede aumentar confianza. Al perder se entrega el premio y los puntos correspondientes a la ronda alcanzada. Solo se concede un título si el jugador completa todas las rondas.

La simulación utiliza una semilla pseudoaleatoria guardada en la carrera. Con el mismo estado y semilla, el resultado es reproducible, lo que hace posible probar y equilibrar el sistema.

### 6.2 Rendimiento y tácticas

El rendimiento combina una ponderación de atributos por superficie, confianza, físico y táctica. No se restan atributos base por superficie: cambia su importancia relativa.

| Superficie | Atributos prioritarios |
|---|---|
| Tierra | Consistencia y mentalidad; partidos más exigentes físicamente. |
| Hard | Reparto equilibrado entre potencia, consistencia y servicio. |
| Hierba | Servicio y potencia; intercambios más cortos. |

| Táctica | Bonificación principal | Riesgo |
|---|---|---|
| Saque y volea | Servicio + mentalidad | Menos eficaz si el saque es bajo. |
| Fondo de pista | Consistencia + potencia | Penalizada con físico muy bajo. |
| Dejada sorpresa | Variación aleatoria controlada | Resultado más volátil. |

La probabilidad de cada ronda se calcula con una curva logística entre el rendimiento del jugador y la dificultad del rival. Se limita entre 4% y 94% para evitar certezas absolutas.

---

## 7. Ranking ATP

Los puntos se registran por torneo, semana y temporada. Al llegar a la misma semana de la temporada siguiente, esos puntos expiran: es la implementación del ciclo de 52 semanas.

El ranking se compara contra una distribución CPU determinista de 1.000 tenistas. Sus anclas actuales son:

| Rango | Puntos de referencia |
|---|---:|
| #1 | 11.000 |
| #3 | 8.000 |
| #10 | 3.500 |
| #50 | 1.000 |
| #100 | 550 |
| #300 | 150 |
| #500 | 15 |
| #1000 | 1 |

Se guarda tanto el ranking actual como el mejor ranking histórico. La interfaz informa de la subida o bajada de puestos tras cada torneo y defensa de puntos.

---

## 8. Fin de carrera y carta de leyenda

El jugador puede retirarse en cualquier momento. La carrera también se cierra al cumplir 38 años o superar la temporada 20.

La carta final muestra:

- Nombre, país y mejor ranking ATP.
- Títulos, balance W/L, caja final y upsets logrados.
- Número de torneos, lesiones y táctica más utilizada.
- Descarga como SVG y compartir mediante Web Share API; si no está disponible, copia el resultado al portapapeles.

---

## 9. Arquitectura técnica implementada

```text
src/engine.ts          Motor TypeScript puro y testeable
src/app.ts             Renderizado, navegación y persistencia web
public/                HTML, CSS, manifest, icono y service worker
server.js              Servidor local restringido a /public
tests/engine.test.mjs  Pruebas de regresión con node:test
```

- **TypeScript:** compilación estricta a módulos ES mediante `tsc`.
- **Persistencia:** `localStorage` con validación de esquema al cargar.
- **PWA:** manifest, icono SVG y caché de los recursos principales con service worker.
- **Seguridad local:** el servidor solo sirve `public`, bloquea rutas inválidas y `.git`, usa CSP y `X-Content-Type-Options: nosniff`.
- **Accesibilidad:** etiquetas de formulario, foco visible, controles nativos y mensajes de estado.

### Calidad y comandos

```powershell
npm start  # Compila y sirve la PWA en http://localhost:3000
npm test   # Compila y ejecuta pruebas del motor
```

La suite actual valida límites de recursos, acceso económico, semilla determinista, caducidad a 52 semanas y salarios de staff.

---

## 10. Próximas iteraciones

El MVP cubre el bucle completo. Estas extensiones mejorarían fidelidad y profundidad sin cambiar su núcleo:

1. Calendario completo ATP/Challenger con más ciudades, categorías 125/500 y qualies.
2. Rivales CPU con nombres, estilos, historial y ranking que evoluciona entre semanas.
3. Más atributos (movimiento, devolución, resistencia), rivalidades y eventos narrativos no repetibles.
4. Exportación PNG de la carta, analítica opt-in y sincronización de partida en cuenta.
5. Empaquetado con Capacitor para Android/iOS y pruebas E2E de interfaz en navegadores móviles.
