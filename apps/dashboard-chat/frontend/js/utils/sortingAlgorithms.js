/**
 * ============================================================================
 * JERARQUÍA DE ALGORITMOS DE ORDENAMIENTO (Sección II.6.9 del Blueprint Maestro)
 * - Radix Sort O(N * K): El más rápido absoluto para listas numéricas sin comparaciones (IDs de solicitudes).
 * - QuickSort O(N log N): Ordenamiento general de alto rendimiento para fechas y textos.
 * Autor Oficial: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

(function(window) {
    'use strict';

    const SortingAlgorithms = {
        /**
         * Radix Sort O(N * K) para ordenar solicitudes por ID numérico en tiempo ultra-rápido
         */
        radixSortById(arr, ascending = true) {
            if (!Array.isArray(arr) || arr.length <= 1) return arr;
            let list = [...arr];

            // Obtener el valor máximo de ID
            let maxId = 0;
            for (let i = 0; i < list.length; i++) {
                const id = parseInt(list[i].id, 10) || 0;
                if (id > maxId) maxId = id;
            }

            // Conteo por dígitos (LSD)
            for (let exp = 1; Math.floor(maxId / exp) > 0; exp *= 10) {
                list = this._countingSortByDigit(list, exp);
            }

            return ascending ? list : list.reverse();
        },

        _countingSortByDigit(arr, exp) {
            const output = new Array(arr.length);
            const count = new Array(10).fill(0);

            for (let i = 0; i < arr.length; i++) {
                const id = parseInt(arr[i].id, 10) || 0;
                const digit = Math.floor(id / exp) % 10;
                count[digit]++;
            }

            for (let i = 1; i < 10; i++) {
                count[i] += count[i - 1];
            }

            for (let i = arr.length - 1; i >= 0; i--) {
                const id = parseInt(arr[i].id, 10) || 0;
                const digit = Math.floor(id / exp) % 10;
                output[count[digit] - 1] = arr[i];
                count[digit]--;
            }

            return output;
        },

        /**
         * QuickSort O(N log N) para ordenar solicitudes por Fecha o Texto
         */
        quickSort(arr, key = 'fecha', ascending = false) {
            if (!Array.isArray(arr) || arr.length <= 1) return arr;
            const pivot = arr[Math.floor(arr.length / 2)];
            const left = [];
            const middle = [];
            const right = [];

            for (let i = 0; i < arr.length; i++) {
                const item = arr[i];
                const valA = item[key];
                const valP = pivot[key];

                if (valA === valP) {
                    middle.push(item);
                } else if (ascending ? valA < valP : valA > valP) {
                    left.push(item);
                } else {
                    right.push(item);
                }
            }

            return [
                ...this.quickSort(left, key, ascending),
                ...middle,
                ...this.quickSort(right, key, ascending)
            ];
        }
    };

    window.SortingAlgorithms = SortingAlgorithms;
})(window);
