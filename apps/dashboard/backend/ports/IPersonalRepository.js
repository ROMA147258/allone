/**
 * PUERTO DE SALIDA (Driven Port): IPersonalRepository
 * Arquitectura Hexagonal — Define el contrato que cualquier adaptador de persistencia
 * (GoogleSheetsAdapter, PostgresAdapter, LocalJsonAdapter) debe implementar.
 */

class IPersonalRepository {
    async findAll(forceRefresh = false) {
        throw new Error('Método findAll() no implementado en el adaptador de persistencia.');
    }

    async findById(id) {
        throw new Error('Método findById() no implementado en el adaptador de persistencia.');
    }

    async save(personalEntity) {
        throw new Error('Método save() no implementado en el adaptador de persistencia.');
    }

    async update(id, personalData) {
        throw new Error('Método update() no implementado en el adaptador de persistencia.');
    }

    async delete(id) {
        throw new Error('Método delete() no implementado en el adaptador de persistencia.');
    }
}

module.exports = IPersonalRepository;

