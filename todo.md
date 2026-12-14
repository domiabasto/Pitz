# Birlo (antes Pitz) — pendientes

## MVP
- [x] Cuentas: mecánico (registro), refaccionaria (alta por admin), admin
- [x] Inventario por CSV (Excel o exportación del sistema de la tienda)
- [x] Búsqueda con mapa gratis, pines con total, lista «te conviene más», filtros, envío o recoger
- [x] Solicitudes de cotización y respuesta de tiendas en el radio
- [x] Pedido: la tienda confirma existencia → se pide repartidor a DomiRider; seguimiento cada 20 s
- [ ] Domi: perfil de origen `birlo` (prefijo BR) y llave `dr_live_` con source `birlo` (ver docs/INTEGRACION_DOMIRIDER.md)
- [ ] Dueño: decidir dónde se publica Pitz (dominio, servidor, base de datos)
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
- [x] Cambio de nombre de Pitz a Birlo en la app (2026-12-14)
- [ ] Logo e ícono de Birlo y decidir colores (negro/amarillo o azul/blanco)
- [ ] Dueño: renombrar el repo de GitHub a `birlo`
