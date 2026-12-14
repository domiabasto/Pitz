# Pitz — pendientes

## MVP
- [x] Cuentas: mecánico (registro), refaccionaria (alta por admin), admin
- [x] Inventario por CSV (Excel o exportación del sistema de la tienda)
- [x] Búsqueda con mapa gratis, pines con total, lista «te conviene más», filtros, envío o recoger
- [x] Solicitudes de cotización y respuesta de tiendas en el radio
- [x] Pedido: la tienda confirma existencia → se pide repartidor a DomiRider; seguimiento cada 20 s
- [ ] Domi: perfil de origen `pitz` (prefijo PZ) y llave `dr_live_` con source `pitz` (ver docs/INTEGRACION_DOMIRIDER.md)
- [ ] Dueño: decidir dónde se publica Pitz (dominio, servidor, base de datos) — vista previa lista para Railway (docs/DESPLIEGUE_RAILWAY.md)
- [x] Vista previa pública: config Railway, datos demo (`MODO_DEMO`) y DomiRider simulado (`DOMIRIDER_SIMULADO`)
- [ ] Dueño: crear el proyecto en Railway (pasos en docs/DESPLIEGUE_RAILWAY.md)
- [ ] Dueño: modelo de cobro (comisión % a la refaccionaria o cuota mensual); hoy sólo se guarda `comisionPct`

## Siguiente
- [ ] Foto de la pieza en la solicitud (subida a S3)
- [ ] Avisos push/WhatsApp a la tienda cuando llega solicitud o pedido (hoy: pantalla con sonido)
- [ ] Conector de inventario para el primer sistema real que usen las tiendas (Aspel SAE / Microsip / CONTPAQi / Odoo)
- [ ] Catálogo propio de piezas con equivalencias (número de parte ↔ marcas ↔ vehículos)
- [ ] Webhook de DomiRider a Pitz en lugar de sondeo
- [ ] Mercado Pago
- [ ] Apps Android/iOS (Capacitor) cuando la web esté probada
- [ ] Proveedor de mosaicos de mapa propio si crece el uso (MapTiler/Stadia)
- [x] Pantalla Buscar con diseño «Radar» (propuesta 01) y foto de la pieza en resultados
- [ ] Subir/cambiar la foto de una pieza desde el panel de la tienda (hoy sólo por CSV)
- [ ] Aplicar migración 0001_foto_inventario al publicar
- [x] Inicio sin mapa (buscador, recientes, categorías, pedidos en curso); el Radar se abre al buscar
- [ ] «Mis carros» guardados en el Inicio para buscar con el vehículo ya puesto
