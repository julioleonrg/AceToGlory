# GAME DESIGN DOCUMENT (GDD)
## **ACE TO GLORY: ATP TENNIS CAREER SIMULATOR**
**Versión:** 1.0.0  
**Fecha:** Julio 2026  
**Documento de Diseño de Juego (GDD)**  
**Target:** Web / Mobile-First (PWA / Hybrid App)  
**Género:** Text-Based Sports Strategy / Narrative Career Simulator  

---

## 1. VISIÓN GENERAL DEL JUEGO & PILARES DE DISEÑO

### 1.1 Pitch Principal
*Ace to Glory* es un simulador narrativo y de gestión táctica en el que el jugador asume el rol de un tenista profesional desde sus inicios en los torneos más modestos (ITF / Futures) hasta el Olimpo del tenis mundial. A través de decisiones ultrarrápidas pero con un gran peso estratégico, el usuario debe gestionar sus atributos físicos, psicológicos y económicos para escalar en el **Ranking ATP**, ganar Grand Slams y construir una carrera legendaria.

### 1.2 Pilares Fundamentales (Core Pillars)
1. **Acción/Reacción Transparente (Impacto Real):** No hay decisiones triviales. Cada elección impacta directamente en variables matemáticas visibles u ocultas (fatiga, confianza, presupuesto, ranking).
2. **Ciclo de Partida Rápida (Pick-and-Play):** Una carrera completa dura entre 4 y 8 minutos (20 a 30 decisiones clave por temporada, 10-15 temporadas máximo).
3. **Fidelidad al Tenis Real (ATP Ecosystem):** Sistema de puntos, superficies, categorías de torneos, cuadros de eliminatorias y factor psicológico (*Clutch*) adaptados rigurosamente de la ATP.
4. **Viralidad e Identidad Visual (Shareability):** Pantalla final de resumen tipo "Boleto de Leyenda" extremadamente visual para compartir en Twitter/X, Instagram y Reddit.

---

## 2. ARQUITECTURA DE MÉTRICAS Y ATRIBUTOS

El motor del juego opera sobre cuatro capas de métricas: **Atributos Técnicos**, **Estados Dinámicos**, **Recursos Económicos/Humanos** y el **Ranking ATP**.

```
+-----------------------------------------------------------------------+
|                           JUGADOR (PLAYER)                            |
+------------------------------------+----------------------------------+
| ATRIBUTOS TÉCNICOS (Base 1-100)    | ESTADOS DINÁMICOS (Base 0-100)   |
| - Potencia de Golpeo (PWR)         | - Estado Físico / Fatiga (PHY)   |
| - Consistencia / Fondo (CON)       | - Confianza / Moral (CNF)        |
| - Servicio / Saque (SRV)           | - Factor Mental / Clutch (MNT)   |
| - Dominio de Superficie (SURF)     | - Nivel de Lesión (INJ %)        |
+------------------------------------+----------------------------------+
| RECURSOS                           | MÉTRICAS ATP                     |
| - Presupuesto ($ / Prize Money)    | - Puntos ATP Actuales            |
| - Reputación / Patrocinios (REP)   | - Ranking ATP (Posición #)       |
| - Staff (Entrenador, Fisioterapeuta)| - Puntos a Defender (Rolling)   |
+------------------------------------+----------------------------------+
```

### 2.1 Atributos Técnicos (Performance Attributes)
Determinan la efectividad en pista. Rango inicial: **35 - 50**. Rango Máximo: **99**.

* **POT (Potencia / PWR):** Modifica la probabilidad de conectar tiros ganadores (*winners*).
* **CON (Consistencia / CON):** Reduce la tasa de errores no forzados (*unforced errors*). Crucial en partidos largos y en tierra batida.
* **SRV (Servicio / SRV):** Aumenta la eficacia en puntos de servicio y facilita mantener el saque en momentos de alta presión.
* **MNT (Mentalidad / Clutch):** Ponderación aplicada exclusivamente en puntos decisivos (*Break Points*, *Set Points*, *Tie-Breaks*).

### 2.2 Dominio de Superficies (Surface Specialization)
Cada superficie aplica un multiplicador a los atributos base del jugador y del rival:

$$	ext{Rendimiento Efectivo} = 	ext{Stats Base} 	imes 	ext{Multiplicador de Superficie}$$

* **Tierra Batida (Clay):** Premia la Consistencia (+20% impacto de CON) y el Físico. Reduce impacto del Saque (-20%).
* **Pista Rápida (Hard):** Balanceado. Premia Potencia (+10% PWR) y Servicio (+10% SRV).
* **Hierba (Grass):** Puntos cortos. Premia Servicio (+25% SRV) y Potencia (+15% PWR). Reduce impacto de Consistencia (-15%).

### 2.3 Estados Dinámicos (Dynamic Status)
Varían constantemente tras cada decisión, partido o entrenamiento.

* **Físico / Fatiga (PHY) [0 - 100]:** Empieza en 100. Disminuye con partidos largos y viajes. Si cae por debajo de 30, la probabilidad de **Lesión (INJ)** escala exponencialmente.
* **Confianza (CNF) [0 - 100]:** Sube con victorias ante rivales de superior ranking; baja con derrotas ante rivales inferiores. Si CNF > 80, el jugador gana +10% en estadísticas clave durante momentos *Clutch*.
* **Riesgo de Lesión (INJ %) [0% - 100%]:** Calculado mediante la fórmula:

$$	ext{Riesgo Lesión} = \max\left(0, rac{80 - 	ext{PHY}}{1.5}ight) + 	ext{Factor Superficie}$$

### 2.4 Economía y Staff
* **Dinero ($ USD):** Ganado por *Prize Money* de torneos y contratos de patrocinio. Necesario para pagar inscripciones, viajes y sueldos del staff.
* **Staff:**
  * *Entrenador Elite:* +20% a las ganancias de atributo en entrenamientos. Coste: \$5,000/mes.
  * *Fisioterapeuta TOP:* Recupera +15 de PHY por semana de descanso. Coste: \$3,500/mes.
  * *Psicólogo Deportivo:* Evita que la Confianza baje de 30 tras derrotas consecutivas. Coste: \$2,500/mes.

---

## 3. SISTEMA DE RANKING Y ESTRUCTURA ATP

El motor implementa una simplificación fiel del sistema de **Puntos ATP rodantes (52 semanas)**.

### 3.1 Escala de Torneos y Distribución de Puntos

| Categoria | Puntos Campeón | Puntos Finalista | Puntos SF | Puntos QF | Coste Viaje / Entrada | Dificultad Rival (OVR Medios) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **ITF World Tour** | 15 - 25 | 8 | 4 | 1 | \$500 - \$1,000 | OVR 40 - 55 |
| **ATP Challenger** | 75 - 125 | 50 | 30 | 16 | \$1,500 - \$3,000 | OVR 55 - 70 |
| **ATP 250** | 250 | 165 | 100 | 50 | \$4,000 | OVR 68 - 80 |
| **ATP 500** | 500 | 330 | 200 | 100 | \$6,000 | OVR 78 - 88 |
| **ATP Masters 1000** | 1000 | 650 | 400 | 200 | \$8,000 | OVR 82 - 93 |
| **Grand Slam** | 2000 | 1300 | 800 | 400 | \$12,000 | OVR 85 - 99 |

### 3.2 Algoritmo de Cálculo de Ranking
1. El jugador acumula puntos en un array de 52 semanas (representadas por turnos en el juego).
2. El Ranking ATP se recalcula cada turno ordenando el total de puntos del jugador frente a una **Tabla Simulada de 500 Tenistas CPU** con curvas de distribución realista.

```
       RANKING ATP (DISTRIBUCIÓN SIMULADA CPU)
       ---------------------------------------
       #1 - #3 ATP      : 8,000 - 12,000 Pts (OVR 92-98)
       #4 - #10 ATP     : 3,500 - 7,999 Pts  (OVR 86-93)
       #11 - #50 ATP    : 1,000 - 3,499 Pts  (OVR 78-86)
       #51 - #100 ATP   : 550 - 999 Pts      (OVR 70-78)
       #101 - #300 ATP  : 150 - 549 Pts      (OVR 55-70)
       #301 - #1000 ATP : 1 - 149 Pts        (OVR 35-55)
```

---

## 4. EL BUCLE DE DECISIONES (GAMEPLAY LOOP)

El flujo de juego está diseñado para maximizar la velocidad y la tensión dramática en cada decisión.

```
                    +--------------------------------+
                    | INICIO DE TEMPORADA / BLOQUE   |
                    +---------------+----------------+
                                    |
                                    v
                    +--------------------------------+
                    |  FOTOGRAMA DE PLANIFICACIÓN   |
                    |  Decisión de Gira / Calendario |
                    +---------------+----------------+
                                    |
                                    v
                    +--------------------------------+
                    | EVENTO DE PREPARACIÓN / STAFF  |
                    | Entrenar / Descansar / Sponsor |
                    +---------------+----------------+
                                    |
                                    v
                    +--------------------------------+
                    |  MOTOR SIMULADOR DE TORNEO     |
                    |  (Rondas previas calculadas)   |
                    +---------------+----------------+
                                    |
                                    v
                    +--------------------------------+
                    | MOMENTO CRÍTICO (MATCH CLUTCH) |
                    | Decisión Táctica en Partido    |
                    +---------------+----------------+
                                    |
                                    v
                    +--------------------------------+
                    | CÁLCULO DE RESULTADO Y PUNTOS  |
                    | Actualización de Ranking & $   |
                    +---------------+----------------+
                                    |
     [¿Fin de Carrera?]-------------+------------- [Continúa]
             |                                           |
             v                                           v
+------------------------+                 (Siguiente Bloque/Torneo)
| DASSBOARD FINAL SHARE  |
+------------------------+
```

### 4.1 Tipos de Decisiones y Ejemplos Concretos

El juego presenta tres categorías de decisiones durante la partida:

#### A. Decisiones de Calendario y Riesgo Financiero
* **Escenario:** Es la temporada de Tierra Batida. Estás en el puesto **#105 ATP**.
  * **Opción A (Conservadora):** Jugar el *Challenger de Madrid*. 
    * *Coste:* \$1,500 | *Probabilidad Victoria:* 75% | *Puntos esperados:* +75 Pts. (Asegura entrar al Top 100).
  * **Opción B (Arriesgada):** Pedir Wildcard/Qualy para el *Master 1000 de Roma*.
    * *Coste:* \$5,000 | *Probabilidad Victoria:* 30% | *Riesgo:* Si pierdes en R1, ganas 10 pts y pierdes dinero. Si pasas a QF, sumas +200 pts.

#### B. Decisiones Tácticas en Pista (Momento Clutch)
* **Escenario:** Semifinal de Roland Garros. 5º Set, 5-6 en el marcador, 30-40 (Punto de Partido en contra). Tu Fatiga está en 25% (Agotado).
  * **Opción A:** *Servicio y Volea desesperado.* (Usa SRV + MNT. Ignora la fatiga. Alta probabilidad de Winner o de Doble Falta).
  * **Opción B:** *Intercambio largo desde el fondo buscando el error del rival.* (Usa CON + PWR. Aplica penalización de -30% por Fatiga extrema).
  * **Opción C:** *Dejada / Drop shot sorpresivo.* (Factor suerte alto. Si el rival tiene baja agilidad, gana el punto directo).

#### C. Decisiones Narrativas y Dilemas Éticos
* **Escenario:** Un patrocinador de apuestas te ofrece \$50,000 por promocionar su marca, pero tu nivel de Confianza / Reputación pública caerá un -20%.
  * **Opción A:** Aceptar el dinero (Permite contratar al mejor fisioterapeuta del circuito).
  * **Opción B:** Rechazar (Mantiene intacta la moral de tu equipo y el apoyo del público).

---

## 5. MOTOR SIMULADOR DE PARTIDOS (MATCH ENGINE)

El cálculo del ganador de un partido combina atributos, estados y factores aleatorios controlados.

### 5.1 Fórmula General de Probabilidad de Victoria
Para un partido entre el Jugador ($P$) y el Rival ($R$):

$$	ext{Rating}_P = (	ext{OVR}_P 	imes 	ext{Mod}_{	ext{Superficie}}) + (	ext{CNF}_P 	imes 0.2) - (	ext{Fatiga}_P 	imes 0.3) + (	ext{MNT}_P 	imes 	ext{Factor}_{	ext{Clutch}})$$

$$	ext{Rating}_R = (	ext{OVR}_R 	imes 	ext{Mod}_{	ext{Superficie}})$$

$$	ext{Probabilidad de Victoria } P = rac{1}{1 + 10^{(	ext{Rating}_R - 	ext{Rating}_P)/20}}$$

### 5.2 Determinación de Resultados Cortos
Para mantener la fluidez, no se simulan todos los puntos. El motor simula el partido por sets en cuestión de milisegundos y pausa únicamente cuando salta un **Momento Clutch Interactivo** para el usuario.

---

## 6. PANTALLA FINAL Y FACTOR VIRAL (THE LEGEND CARD)

Al retirarse el jugador (por edad, acumulación de lesiones o decisión propia), el juego genera una pantalla final renderizada mediante canvas/SVG lista para ser descargada o compartida con un clic.

### 6.1 Contenido de la Carta "Leyenda ATP"
* **Encabezado:** Nombre del Jugador + Bandera de País + Apodo dinámico (ej: *"El Rey de la Tierra"*, *"El Gigante Incomprendido"*, *"La Promesa Rota"*).
* **Métrica Estrella:** **Peak ATP Ranking** (Ej: **#1 del Mundo** en dorado, o **#42 ATP** en plata).
* **Palmarés de Vitrina (Badges Visuales):**
  * Íconos de Copas de Grand Slam (Aus Open, Roland Garros, Wimbledon, US Open).
  * Total de Títulos ATP (Grand Slams, Masters 1000, ATP 250/500).
* **Estadísticas de Carrera:**
  * W/L Ratio (Ej: 542 Victorias / 210 Derrotas).
  * Total Prize Money acumulado.
  * Mayor Rivalidad (Nombre del rival ficticio contra el que más veces jugó).
* **Call to Action (CTA):** "¡Intenta superar mi carrera en [Link/TuDominio.com]!"

---

## 7. ARQUITECTURA TÉCNICA Y HOJA DE RUTA DE DESARROLLO

### 7.1 Stack Tecnológico Recomendado
* **Frontend:** React + Tailwind CSS + Framer Motion (para animaciones fluidas en móviles).
* **State Management:** Zustand o Redux Toolkit (para manejar el estado global de la carrera de forma superligera).
* **Engine Simulación:** Módulo TypeScript independiente, desacoplado de la UI (`@engine/tennis-sim.ts`).
* **Empaquetado App (Fase 2):** CapacitorJS (Permite publicar el código Web directamente en App Store y Google Play con minimal cambios).

### 7.2 Hoja de Ruta (Roadmap)
1. **Fase 1 (Semanas 1-2):** Desarrollo del Engine matemático en TypeScript + tests unitarios de simulación de partidos y ranking.
2. **Fase 2 (Semanas 3-4):** UI/UX en React + Tailwind (Diseño Mobile-First, cartas de eventos, feedback visual de stats).
3. **Fase 3 (Semana 5):** Integración de pantalla de resumen/compartir con `html2canvas` + Beta Testing de balanceo.
4. **Fase 4 (Semana 6+):** Lanzamiento Web PWA -> Evaluación de métricas -> Exportación a APK/iOS con Capacitor.
