const fs = require('fs');
const path = require('path');

// Obtener el nombre del módulo desde los argumentos de la terminal
const moduleInput = process.argv[2];

if (!moduleInput) {
  console.error('❌ Error: Debes especificar el nombre del módulo. Ejemplo: pnpm gen user');
  process.exit(1);
}

// Funciones utilitarias para formatear nombres de archivos y clases
const toKebabCase = (str) =>
  str
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();

const toCamelCase = (str) =>
  str.replace(/-([a-z])/g, (g) => g[1].toUpperCase());

const toPascalCase = (str) => {
  const camel = toCamelCase(str);
  return camel.charAt(0).toUpperCase() + camel.slice(1);
};

const toSingular = (str) => {
  if (str.endsWith('ies')) return str.slice(0, -3) + 'y';
  if (str.endsWith('s') && !str.endsWith('ss')) return str.slice(0, -1);
  return str;
};

// Formatear nombres clave
const rawModuleName = toKebabCase(moduleInput); // ej: expense-nodes
const singularKebab = toSingular(rawModuleName); // ej: expense-node
const pascalModuleName = toPascalCase(rawModuleName); // ej: ExpenseNodes
const pascalSingularName = toPascalCase(singularKebab); // ej: ExpenseNode

const baseDir = path.join(process.cwd(), 'src', 'modules', rawModuleName);

// Definición de las subcarpetas a crear
const dirs = [
  path.join(baseDir, 'domain', 'interfaces'),
  path.join(baseDir, 'dto'),
  path.join(baseDir, 'controllers'),
  path.join(baseDir, 'services')
];

console.log(`🚀 Iniciando la creación del módulo [${pascalModuleName}] en ${baseDir}...`);

// 1. Crear directorios recursivamente
dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Helper para escribir archivos
const writeFile = (filePath, content) => {
  fs.writeFileSync(filePath, content.trim() + '\n', 'utf8');
  console.log(`   ✨ Creado: ${path.relative(process.cwd(), filePath)}`);
};

// 2. Generar Plantilla de Entidad (Entity)
const entityPath = path.join(baseDir, 'domain', `${singularKebab}.entity.ts`);
const entityContent = `
import { Entity, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('${rawModuleName.replace(/-/g, '_')}')
export class ${pascalSingularName}Entity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
`;
writeFile(entityPath, entityContent);

// 3. Generar DTOs (Create y Update)
const createDtoPath = path.join(baseDir, 'dto', `create-${singularKebab}.dto.ts`);
const createDtoContent = `
import { IsNotEmpty, IsString } from 'class-validator';

export class Create${pascalSingularName}Dto {
  // Define tus campos de validación aquí
}
`;
writeFile(createDtoPath, createDtoContent);

const updateDtoPath = path.join(baseDir, 'dto', `update-${singularKebab}.dto.ts`);
const updateDtoContent = `
import { PartialType } from '@nestjs/mapped-types';
import { Create${pascalSingularName}Dto } from './create-${singularKebab}.dto';

export class Update${pascalSingularName}Dto extends PartialType(Create${pascalSingularName}Dto) {}
`;
writeFile(updateDtoPath, updateDtoContent);

// 4. Generar Servicio (Service)
const servicePath = path.join(baseDir, 'services', `${rawModuleName}.service.ts`);
const serviceContent = `
import { Injectable, NotFoundException } from '@nestjs/common';
import { Create${pascalSingularName}Dto } from '../dto/create-${singularKebab}.dto';
import { Update${pascalSingularName}Dto } from '../dto/update-${singularKebab}.dto';

@Injectable()
export class ${pascalModuleName}Service {
  async create(createDto: Create${pascalSingularName}Dto) {
    return { message: 'Action adds a new ${singularKebab}' };
  }

  async findAll() {
    return { message: 'Action returns all ${rawModuleName}' };
  }

  async findOne(id: string) {
    return { message: \`Action returns a #\${id} ${singularKebab}\` };
  }

  async update(id: string, updateDto: Update${pascalSingularName}Dto) {
    return { message: \`Action updates a #\${id} ${singularKebab}\` };
  }

  async remove(id: string) {
    return { message: \`Action removes a #\${id} ${singularKebab}\` };
  }
}
`;
writeFile(servicePath, serviceContent);

// 5. Generar Controlador (Controller)
const controllerPath = path.join(baseDir, 'controllers', `${rawModuleName}.controller.ts`);
const controllerContent = `
import { Controller, Get, Post, Body, Patch, Param, Delete, ParseUUIDPipe } from '@nestjs/common';
import { ${pascalModuleName}Service } from '../services/${rawModuleName}.service';
import { Create${pascalSingularName}Dto } from '../dto/create-${singularKebab}.dto';
import { Update${pascalSingularName}Dto } from '../dto/update-${singularKebab}.dto';

@Controller('${rawModuleName}')
export class ${pascalModuleName}Controller {
  constructor(private readonly ${toCamelCase(rawModuleName)}Service: ${pascalModuleName}Service) {}

  @Post()
  create(@Body() createDto: Create${pascalSingularName}Dto) {
    return this.${toCamelCase(rawModuleName)}Service.create(createDto);
  }

  @Get()
  findAll() {
    return this.${toCamelCase(rawModuleName)}Service.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.${toCamelCase(rawModuleName)}Service.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updateDto: Update${pascalSingularName}Dto) {
    return this.${toCamelCase(rawModuleName)}Service.update(id, updateDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.${toCamelCase(rawModuleName)}Service.remove(id);
  }
}
`;
writeFile(controllerPath, controllerContent);

// 6. Generar Módulo (Module)
const modulePath = path.join(baseDir, `${rawModuleName}.module.ts`);
const moduleContent = `
import { Module } from '@nestjs/common';
import { ${pascalModuleName}Controller } from './controllers/${rawModuleName}.controller';
import { ${pascalModuleName}Service } from './services/${rawModuleName}.service';

@Module({
  controllers: [${pascalModuleName}Controller],
  providers: [${pascalModuleName}Service],
  exports: [${pascalModuleName}Service],
})
export class ${pascalModuleName}Module {}
`;
writeFile(modulePath, moduleContent);

console.log(`\n✅ ¡Módulo [${pascalModuleName}] creado con éxito con todos sus boilerplates!`);