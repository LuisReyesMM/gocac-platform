import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const Certificado = ({ nombreAlumno, nombreCurso }) => {
  const certificadoRef = useRef(null);
  const [descargando, setDescargando] = useState(false);

  // Obtenemos la fecha de hoy en formato bonito
  const fechaHoy = new Date().toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const descargarPDF = async () => {
    setDescargando(true);
    const elemento = certificadoRef.current;
    
    try {
      // 1. El fotógrafo toma la captura del diseño en alta calidad
      const canvas = await html2canvas(elemento, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      
      // 2. El empaquetador crea una hoja tamaño carta horizontal (landscape)
      const pdf = new jsPDF('landscape', 'mm', 'letter');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      // 3. Pegamos la foto en el PDF y lo descargamos
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Certificado_GOCAC_${nombreAlumno.replace(/\s+/g, '_')}.pdf`);
    } catch (error) {
      console.error("Error al generar el PDF:", error);
    } finally {
      setDescargando(false);
    }
  };

  return (
    <div className="flex flex-col items-center mt-8 p-6 bg-white border border-gray-200 rounded-xl shadow-lg animate-fade-in">
      <h3 className="text-2xl font-bold text-green-600 mb-4">🎓 ¡Aprobaste! Tu constancia de demostración está lista</h3>
      
      {/* Contenedor Oculto/Visible del Certificado */}
      <div className="overflow-x-auto w-full flex justify-center mb-6 border-4 border-gray-100 p-4 bg-gray-50 rounded-lg">
        
        {/* 👇 ESTE ES EL CUADRO EXACTO QUE SE VOLVERÁ PDF 👇 */}
        <div 
          ref={certificadoRef} 
          className="bg-white relative p-12 flex flex-col justify-center"
          style={{ width: '1000px', height: '700px', border: '15px solid #1e3a8a' }} // Borde Azul GOCAC
        >
          {/* Borde interior dorado */}
          <div className="absolute inset-4 border-4 border-yellow-500 pointer-events-none"></div>
          
          <div className="text-center z-10">
            <h1 className="text-6xl font-extrabold text-blue-900 tracking-widest uppercase mb-2">GOCAC</h1>
            <p className="text-2xl text-gray-500 tracking-widest uppercase mb-12">Constancia de demostración — sin acreditación oficial</p>
            
            <p className="text-xl text-gray-700 mb-4">Se otorga el presente certificado a:</p>
            <h2 className="text-5xl font-bold text-gray-900 mb-8 italic border-b-2 border-gray-300 pb-2 inline-block px-12">
              {nombreAlumno}
            </h2>
            
            <p className="text-xl text-gray-700 mb-4">Por haber completado con éxito y demostrado dominio técnico en:</p>
            <h3 className="text-4xl font-bold text-blue-800 mb-16 max-w-3xl mx-auto leading-tight">
              {nombreCurso}
            </h3>
            
            <div className="flex justify-between items-end px-20 mt-12">
              <div className="text-center">
                {/* Firma del Director */}
                <div className="font-signature text-3xl text-gray-800 mb-1">Luis Reyes</div>
                <div className="border-b-2 border-gray-800 w-56 mb-2"></div>
                <p className="text-gray-600 font-bold text-lg">Dirección Académica</p>
              </div>
              
              <div className="text-center flex flex-col items-center">
                {/* Sello de GOCAC */}
                <div className="w-28 h-28 rounded-full border-4 border-yellow-500 flex items-center justify-center mb-4 shadow-sm bg-yellow-50">
                  <span className="text-yellow-600 font-bold text-lg text-center leading-tight">GOCAC<br/>EXCELENCIA<br/>ACADÉMICA</span>
                </div>
                <p className="text-gray-600 font-medium">Expedido en México el: <br/>{fechaHoy}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button 
        onClick={descargarPDF}
        disabled={descargando}
        className={`px-10 py-4 rounded-xl font-bold text-white text-xl transition-all shadow-xl hover:-translate-y-1 ${descargando ? 'bg-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-green-500 to-green-700 hover:from-green-600 hover:to-green-800'}`}
      >
        {descargando ? 'Procesando Documento...' : '📥 Descargar Mi Certificado en PDF'}
      </button>
    </div>
  );
};

export default Certificado;