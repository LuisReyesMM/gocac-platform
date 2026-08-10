import React from 'react';
import { Link } from 'react-router-dom';

const CourseCard = ({ course }) => {
  return (
    <Link
      to={`/curso/${course._id}`}
      className="block overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-lg"
    >
      <div className="relative h-32 bg-gray-100">
        {course.image ? (
          <img
            src={course.image}
            alt={course.title || 'Curso GOCAC'}
            width="640"
            height="256"
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-medium text-gray-400">
            GOCAC
          </div>
        )}
      </div>

      <div className="p-4">
        <div className="mb-2 flex items-center gap-2">
          {course.partnerLogo && (
            <img
              src={course.partnerLogo}
              alt={course.partnerName || 'Institución'}
              width="20"
              height="20"
              loading="lazy"
              decoding="async"
              className="h-5 w-5 object-contain"
            />
          )}

          <span className="text-xs font-medium text-gray-600">
            {course.partnerName || 'GOCAC'}
          </span>
        </div>

        <h3 className="mb-4 h-12 line-clamp-2 font-bold leading-tight text-gray-900">
          {course.title}
        </h3>

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>{course.type}</span>
          <span>•</span>

          <span className="font-bold text-gray-900">
            ★ {course.rating}
          </span>
        </div>
      </div>
    </Link>
  );
};

export default CourseCard;