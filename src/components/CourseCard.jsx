import React from 'react';
import { Link } from 'react-router-dom';

const CourseCard = ({ course }) => {
  return (
    // Aquí está la magia: el enlace ahora usa el ID único de MongoDB
    <Link 
      to={`/curso/${course._id}`} 
      className="block border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow bg-white"
    >
      <div className="relative h-32">
        <img 
          src={course.image} 
          alt={course.title} 
          className="w-full h-full object-cover"
        />
      </div>
      
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          {course.partnerLogo && (
            <img 
              src={course.partnerLogo} 
              alt={course.partnerName} 
              className="w-5 h-5 object-contain"
            />
          )}
          <span className="text-xs text-gray-600 font-medium">{course.partnerName}</span>
        </div>
        
        <h3 className="font-bold text-gray-900 mb-4 line-clamp-2 h-12 leading-tight">
          {course.title}
        </h3>
        
        <div className="flex items-center text-sm text-gray-600 gap-2">
          <span>{course.type}</span>
          <span>•</span>
          <span className="font-bold text-gray-900">★ {course.rating}</span>
        </div>
      </div>
    </Link>
  );
};

export default CourseCard;