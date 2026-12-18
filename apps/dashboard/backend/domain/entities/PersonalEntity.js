/**
 * ENTIDAD DE DOMINIO: PersonalEntity (Arquitectura Hexagonal - Núcleo de Dominio)
 * Representa la entidad pura de un empleado/locador municipal sin dependencias de frameworks o bases de datos.
 */

const ValidationDomainService = require('../validationDomainService');

class PersonalEntity {
    constructor({ id, dni, nombres, cargo, area, sede, estado = 'ACTIVO', sueldo = 0, fechaIngreso = null }) {
        this.id = id || dni;
        this.dni = ValidationDomainService.sanitizeNumeric(dni);
        this.nombres = ValidationDomainService.sanitizeText(nombres);
        this.cargo = ValidationDomainService.sanitizeText(cargo);
        this.area = ValidationDomainService.sanitizeText(area);
        this.sede = ValidationDomainService.sanitizeText(sede);
        this.estado = (estado || 'ACTIVO').toUpperCase();
        this.sueldo = parseFloat(sueldo) || 0;
        this.fechaIngreso = fechaIngreso;

        this.validate();
    }

    validate() {
        if (!this.dni || this.dni.length < 8) {
            throw new Error(`DNI inválido (${this.dni}). Debe contener al menos 8 dígitos numéricos.`);
        }
        if (!this.nombres || this.nombres.trim().length === 0) {
            throw new Error('El nombre del personal no puede estar vacío.');
        }
    }

    esActivo() {
        return this.estado === 'ACTIVO';
    }

    toJSON() {
        return {
            id: this.id,
            dni: this.dni,
            nombres: this.nombres,
            cargo: this.cargo,
            area: this.area,
            sede: this.sede,
            estado: this.estado,
            sueldo: this.sueldo,
            fechaIngreso: this.fechaIngreso
        };
    }
}

module.exports = PersonalEntity;

