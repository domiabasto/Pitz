CREATE TABLE `cotizaciones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`solicitudId` int NOT NULL,
	`refaccionariaId` int NOT NULL,
	`usuarioId` int NOT NULL,
	`precioUnitario` decimal(10,2) NOT NULL,
	`marcaPieza` varchar(80),
	`numeroParte` varchar(80),
	`minutosPreparacion` int NOT NULL DEFAULT 10,
	`notas` text,
	`estado` enum('enviada','aceptada','descartada') NOT NULL DEFAULT 'enviada',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `cotizaciones_id` PRIMARY KEY(`id`),
	CONSTRAINT `cotizaciones_solicitud_tienda` UNIQUE(`solicitudId`,`refaccionariaId`)
);
--> statement-breakpoint
CREATE TABLE `inventario` (
	`id` int AUTO_INCREMENT NOT NULL,
	`refaccionariaId` int NOT NULL,
	`sku` varchar(80) NOT NULL,
	`descripcion` varchar(255) NOT NULL,
	`marca` varchar(80),
	`numeroParte` varchar(80),
	`textoBusqueda` text NOT NULL,
	`aplicaciones` text,
	`precio` decimal(10,2) NOT NULL,
	`existencia` int NOT NULL,
	`actualizadoAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `inventario_id` PRIMARY KEY(`id`),
	CONSTRAINT `inventario_tienda_sku` UNIQUE(`refaccionariaId`,`sku`)
);
--> statement-breakpoint
CREATE TABLE `pedidos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`codigo` varchar(20) NOT NULL,
	`origen` enum('cotizacion','inventario') NOT NULL,
	`solicitudId` int,
	`cotizacionId` int,
	`inventarioId` int,
	`mecanicoId` int NOT NULL,
	`refaccionariaId` int NOT NULL,
	`descripcion` varchar(255) NOT NULL,
	`cantidad` int NOT NULL,
	`precioUnitario` decimal(10,2) NOT NULL,
	`subtotal` decimal(10,2) NOT NULL,
	`envio` decimal(10,2) NOT NULL DEFAULT '0',
	`total` decimal(10,2) NOT NULL,
	`tipoEntrega` enum('envio','recoger') NOT NULL DEFAULT 'envio',
	`metodoPago` enum('efectivo') NOT NULL DEFAULT 'efectivo',
	`destinoDireccion` varchar(255) NOT NULL,
	`destinoLatitud` decimal(10,7) NOT NULL,
	`destinoLongitud` decimal(10,7) NOT NULL,
	`estado` enum('por_confirmar','preparando','listo_recoger','en_camino','entregado','cancelado') NOT NULL DEFAULT 'por_confirmar',
	`motivoCancelacion` varchar(255),
	`domiriderOrderId` varchar(64),
	`domiriderCodigo` varchar(40),
	`domiriderEstado` varchar(30),
	`repartidorNombre` varchar(120),
	`repartidorTelefono` varchar(20),
	`llegadaEstimada` timestamp,
	`errorEnvio` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `pedidos_id` PRIMARY KEY(`id`),
	CONSTRAINT `pedidos_codigo` UNIQUE(`codigo`)
);
--> statement-breakpoint
CREATE TABLE `refaccionarias` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre` varchar(120) NOT NULL,
	`telefono` varchar(20) NOT NULL,
	`direccion` varchar(255) NOT NULL,
	`municipio` varchar(80),
	`latitud` decimal(10,7) NOT NULL,
	`longitud` decimal(10,7) NOT NULL,
	`activa` boolean NOT NULL DEFAULT true,
	`comisionPct` decimal(5,2) NOT NULL DEFAULT '0',
	`fuenteInventario` enum('ninguna','archivo','erp') NOT NULL DEFAULT 'ninguna',
	`sistemaErp` varchar(60),
	`ultimoCorteInventario` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `refaccionarias_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `solicitudes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`mecanicoId` int NOT NULL,
	`vehiculoMarca` varchar(60) NOT NULL,
	`vehiculoModelo` varchar(60) NOT NULL,
	`vehiculoAnio` int NOT NULL,
	`vehiculoMotor` varchar(60),
	`pieza` varchar(200) NOT NULL,
	`numeroParte` varchar(80),
	`cantidad` int NOT NULL DEFAULT 1,
	`notas` text,
	`fotoUrl` varchar(500),
	`direccion` varchar(255) NOT NULL,
	`latitud` decimal(10,7) NOT NULL,
	`longitud` decimal(10,7) NOT NULL,
	`estado` enum('abierta','elegida','cancelada','expirada') NOT NULL DEFAULT 'abierta',
	`expiraAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `solicitudes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `usuarios` (
	`id` int AUTO_INCREMENT NOT NULL,
	`rol` enum('mecanico','refaccionaria','admin') NOT NULL,
	`nombre` varchar(120) NOT NULL,
	`telefono` varchar(20) NOT NULL,
	`passwordHash` varchar(100) NOT NULL,
	`nombreTaller` varchar(120),
	`direccion` varchar(255),
	`latitud` decimal(10,7),
	`longitud` decimal(10,7),
	`refaccionariaId` int,
	`activo` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `usuarios_id` PRIMARY KEY(`id`),
	CONSTRAINT `usuarios_telefono` UNIQUE(`telefono`)
);
--> statement-breakpoint
CREATE INDEX `inventario_parte` ON `inventario` (`numeroParte`);--> statement-breakpoint
CREATE INDEX `pedidos_estado` ON `pedidos` (`estado`);--> statement-breakpoint
CREATE INDEX `solicitudes_estado` ON `solicitudes` (`estado`,`expiraAt`);