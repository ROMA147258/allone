/**
 * ============================================================================
 * COMPRESOR DE IMÁGENES EN CLIENTE (~120 KB - Control 16 del Blueprint Maestro)
 * Optimización Canvas para fotos de evidencia tomadas en smartphones.
 * Evita la saturación de ancho de banda y servidores.
 * Autor: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

(function(window) {
    'use strict';

    const ImageCompressor = {
        /**
         * Comprime un archivo File / Blob de imagen a JPEG ~120 KB
         * @param {File} file 
         * @param {Object} options { maxWidth: 1200, maxHeight: 1200, quality: 0.72 }
         * @returns {Promise<{ base64: string, sizeKB: number }>}
         */
        compress(file, options = {}) {
            const maxWidth = options.maxWidth || 1200;
            const maxHeight = options.maxHeight || 1200;
            const quality = options.quality || 0.72;

            return new Promise((resolve, reject) => {
                if (!file || !file.type.startsWith('image/')) {
                    return reject(new Error('El archivo no es una imagen válida.'));
                }

                const reader = new FileReader();
                reader.readAsDataURL(file);

                reader.onload = (event) => {
                    const img = new Image();
                    img.src = event.target.result;

                    img.onload = () => {
                        let width = img.width;
                        let height = img.height;

                        // Cálculo proporcional de escala
                        if (width > height) {
                            if (width > maxWidth) {
                                height = Math.round((height * maxWidth) / width);
                                width = maxWidth;
                            }
                        } else {
                            if (height > maxHeight) {
                                width = Math.round((width * maxHeight) / height);
                                height = maxHeight;
                            }
                        }

                        const canvas = document.createElement('canvas');
                        canvas.width = width;
                        canvas.height = height;

                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);

                        // Exportar como JPEG comprimido
                        const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
                        const sizeKB = Math.round((compressedBase64.length * 3) / 4 / 1024);

                        resolve({
                            base64: compressedBase64,
                            sizeKB: sizeKB,
                            width: width,
                            height: height
                        });
                    };

                    img.onerror = (err) => reject(err);
                };

                reader.onerror = (err) => reject(err);
            });
        }
    };

    window.ImageCompressor = ImageCompressor;
})(window);
