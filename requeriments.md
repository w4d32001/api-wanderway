# ⚙️ Especificación Formal de Requerimientos Funcionales (RF) - RutaCosto Backend
**Stack:** NestJS + PostgreSQL (PostGIS)

Este documento detalla secuencialmente los Requerimientos Funcionales (RF) del sistema bajo la arquitectura modular del backend, ordenados por prioridad de ejecución lógica de negocio.

---

## 🔐 MODULO 1: AUTENTICACIÓN Y GESTIÓN DE USUARIOS (USER)

*   **RF-01-01: Registro de Usuarios con Identidad Única Cliente-Servidor**
    *   **Descripción:** El sistema debe permitir el registro de nuevos usuarios mediante correo electrónico, nombre de usuario único y contraseña. El backend debe aceptar un `id` en formato `UUIDv4` autogenerado por el cliente (Web/Móvil) para asegurar la compatibilidad con el almacenamiento offline.
    *   **Validación:** La contraseña debe ser encriptada mediante `argon2` o `bcrypt` antes de persistirse en la tabla `users`. El correo y el nombre de usuario no deben existir previamente en la base de datos.
*   **RF-01-02: Autenticación Basada en Tokens Stateless (JWT)**
    *   **Descripción:** El sistema debe validar las credenciales de acceso de un usuario y retornar un JSON Web Token (JWT) firmado, que contenga en su payload el `id` del usuario, su rol y su rango actual.
*   **RF-01-03: Sistema de Recompensas y Asignación Automática de Puntos (XP)**
    *   **Descripción:** El backend debe incrementar dinámicamente el campo `xp_points` de un usuario cuando este ejecute acciones validadas en la comunidad (+100 XP por publicar un itinerario completo, +10 XP por verificar un precio).
*   **RF-01-04: Recálculo de Rango y Score de Fiabilidad**
    *   **Descripción:** El sistema debe actualizar automáticamente el `reliability_score` (0-100%) del usuario basándose en el porcentaje de sus reportes que son aprobados versus los que son marcados como falsos o maliciosos por la moderación.

---

## 📍 MÓDULO 2: GESTIÓN DE DESTINOS GEOLOCALIZADOS (DEST)

*   **RF-02-01: Búsqueda Radial de Puntos Turísticos mediante PostGIS**
    *   **Descripción:** El sistema debe proveer un endpoint de búsqueda que reciba coordenadas de latitud, longitud y un radio en kilómetros, retornando los registros de la tabla `destinations` que se encuentren geométricamente dentro de dicho rango.
*   **RF-02-02: Agregación de Presupuesto Diario Promedio**
    *   **Descripción:** El backend debe ejecutar un proceso de cálculo o actualización en caché del campo `avg_daily_cost` en la tabla `destinations`. Este cálculo debe promediar los costos de todos los itinerarios publicados asignados a ese destino dentro de una ventana móvil de los últimos 90 días.

---

## 🗂️ MÓDULO 3: ITINERARIOS Y BITÁCORAS DE VIAJE (ITIN)

*   **RF-03-01: Instanciación de Itinerarios con Estado de Visibilidad**
    *   **Descripción:** El sistema debe permitir a un usuario autenticado inicializar una bitácora de viaje en la tabla `itineraries`. El itinerario puede guardarse con estado `draft` (oculto en búsquedas globales) o `published`.
*   **RF-03-02: Clasificación de Estilo de Viaje Automática**
    *   **Descripción:** Al cambiar el estado de un itinerario a `published`, el backend debe analizar la sumatoria total del costo y clasificar de forma automatizada el campo `travel_style` en: `backpacker` (si está en el percentil inferior de gasto regional), `moderate`, o `comfort` (percentil superior).

---

## 🚌 MÓDULO 4: NODOS DE GASTO Y TIMELINE GEOSPATIAL (NODE)

*   **RF-04-01: Registro Secuencial de Nodos de Gasto**
    *   **Descripción:** El backend debe guardar las paradas individuales vinculadas a un itinerario específico en la tabla `expense_nodes`. Cada nodo debe obligatoriamente contener una coordenada espacial válida en formato `Point (SRID 4326)` y un número de secuencia entero incremental para armar la polínea lineal del mapa.
*   **RF-04-02: Validación Polimórfica mediante Esquemas JSONB**
    *   **Descripción:** El sistema debe validar el contenido del campo estructurado `meta_details` de acuerdo a la propiedad `category` enviada. Si es `transport`, debe validar que existan campos como `vehicle_type` y `frequency_mins`. Si es `food`, debe validar la presencia de campos de calificación del establecimiento.

---

## ⚖️ MÓDULO 5: VALIDACIÓN COMUNITARIA Y CONTROL DE CALIDAD (VERIF)

*   **RF-05-01: Control de Frecuencia de Votos (Anti-Spam)**
    *   **Descripción:** El sistema debe impedir que un mismo usuario emita más de un voto de precisión en la tabla `expense_verifications` para un mismo `expense_node_id` en un intervalo de 7 días continuos.
*   **RF-05-02: Degradación Automática por Desactualización de Precios**
    *   **Descripción:** Cuando un nodo de gasto reciba más de un 35% de votos negativos (`is_accurate === false`) sobre un tamaño de muestra mínimo de 5 verificaciones, el backend debe actualizar el índice `confidence_score` del itinerario contenedor restándole puntos de confianza.

---

## 🔄 MÓDULO 6: PROCESAMIENTO Y PAQUETES DE SINCRONIZACIÓN OFFLINE (SYNC)

*   **RF-06-01: Inserción Masiva Transaccional Atómica (Bulk Sync)**
    *   **Descripción:** El backend debe exponer un endpoint capaz de procesar un arreglo estructurado (payload JSON masivo) que contenga la declaración de un itinerario junto con múltiples nodos de gasto recolectados localmente en el dispositivo móvil sin internet. El backend debe ejecutar la inserción en un único bloque transaccional de base de datos (`EntityManager.transaction`). Si falla un solo nodo de gasto, toda la operación debe hacer un rollback completo.
*   **RF-06-02: Resolución de Integridad Referencial de Clientes Offline**
    *   **Descripción:** Durante la inserción atómica, el backend debe comprobar que todos los `expense_nodes` que utilicen IDs generados localmente correspondan biunívocamente al `itinerary_id` enviado en el mismo paquete. Si un nodo hace referencia a una clave foránea inexistente o ajena al lote del usuario autenticado, el backend debe abortar la sincronización de manera controlada devolviendo una excepción de negocio estructurada.