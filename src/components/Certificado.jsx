import React, { useRef, useState } from 'react';

const Certificado = ({ nombreAlumno, nombreCurso }) => {
  const certificadoRef = useRef(null);
  const [descargando, setDescargando] = useState(false);

  const fechaHoy = new Date().toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const descargarPDF = async () => {
    setDescargando(true);

    const elemento = certificadoRef.current;

    if (!elemento) {
      setDescargando(false);
      return;
    }

    try {
      // Cargamos estas librerías solamente cuando el alumno
      // realmente solicita descargar su certificado.
      const [
        { default: html2canvas },
        { default: jsPDF },
      ] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);

      const canvas = await html2canvas(elemento, {
        scale: 2,
        useCORS: true,
      });

      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'letter',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const imageRatio = canvas.width / canvas.height;
      const pageRatio = pdfWidth / pdfHeight;

      let finalWidth;
      let finalHeight;

      if (imageRatio > pageRatio) {
        finalWidth = pdfWidth;
        finalHeight = pdfWidth / imageRatio;
      } else {
        finalHeight = pdfHeight;
        finalWidth = pdfHeight * imageRatio;
      }

      const x = (pdfWidth - finalWidth) / 2;
      const y = (pdfHeight - finalHeight) / 2;

      pdf.addImage(
        imgData,
        'PNG',
        x,
        y,
        finalWidth,
        finalHeight
      );

      const nombreSeguro = String(nombreAlumno || 'Alumno')
        .trim()
        .replace(/[^\p{L}\p{N}_-]+/gu, '_');

      pdf.save(`Certificado_GOCAC_${nombreSeguro}.pdf`);
    } catch (error) {
      console.error('Error al generar el PDF:', error);
    } finally {
      setDescargando(false);
    }
  };

  return (
    <div className="flex w-full flex-col items-center text-center">
      <h2 className="mb-6 text-3xl font-bold text-green-700">
        🎓 ¡Aprobaste! Tu certificado oficial está listo
      </h2>

      {/* Contenedor visible del certificado */}
      <div className="mb-6 flex w-full justify-center overflow-x-auto rounded-lg border-4 border-gray-100 bg-gray-50 p-4">
        {/* Este cuadro es el que se convierte en PDF */}
        <div
          ref={certificadoRef}
          className="relative flex flex-col justify-center bg-white p-12"
          style={{
            width: '1000px',
            height: '700px',
            border: '15px solid #1e3a8a',
            flexShrink: 0,
          }}
        >
          {/* Borde interior dorado */}
          <div className="pointer-events-none absolute inset-4 border-4 border-yellow-500" />

          <div className="z-10 text-center">
            <h1 className="mb-2 text-6xl font-extrabold uppercase tracking-widest text-blue-900">
              GOCAC
            </h1>

            <p className="mb-12 text-2xl uppercase tracking-widest text-gray-500">
              Certificado de Finalización
            </p>

            <p className="mb-4 text-xl text-gray-700">
              Se otorga el presente certificado a:
            </p>

            <h2 className="mb-8 inline-block border-b-2 border-gray-300 px-12 pb-2 text-5xl font-bold italic text-gray-900">
              {nombreAlumno}
            </h2>

            <p className="mb-4 text-xl text-gray-700">
              Por haber completado con éxito y demostrado dominio técnico en:
            </p>

            <h3 className="mx-auto mb-16 max-w-3xl text-4xl font-bold leading-tight text-blue-800">
              {nombreCurso}
            </h3>

            <div className="mt-12 flex items-end justify-between px-20">
              <div className="text-center">
                <div className="font-signature mb-1 text-3xl text-gray-800">
                  Luis Reyes
                </div>

                <div className="mb-2 w-56 border-b-2 border-gray-800" />

                <p className="text-lg font-bold text-gray-600">
                  Dirección Académica
                </p>
              </div>

              <div className="flex flex-col items-center text-center">
                <div className="mb-4 flex h-28 w-28 items-center justify-center rounded-full border-4 border-yellow-500 bg-yellow-50 shadow-sm">
                  <span className="text-center text-lg font-bold leading-tight text-yellow-600">
                    GOCAC
                    <br />
                    EXCELENCIA
                    <br />
                    ACADÉMICA
                  </span>
                </div>

                <p className="font-medium text-gray-600">
                  Expedido en México el:
                  <br />
                  {fechaHoy}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={descargarPDF}
        disabled={descargando}
        className={`rounded-xl px-10 py-4 text-xl font-bold text-white shadow-xl transition-all hover:-translate-y-1 ${
          descargando
            ? 'cursor-not-allowed bg-gray-400'
            : 'bg-gradient-to-r from-green-500 to-green-700 hover:from-green-600 hover:to-green-800'
        }`}
      >
        {descargando
          ? 'Procesando documento...'
          : '📥 Descargar mi certificado en PDF'}
      </button>
    </div>
  );
};

export default Certificado;