import { Link } from 'react-router-dom';

export default function ListingCard({ listing }) {
  const imageUrl = listing.images?.[0]?.url || 'https://via.placeholder.com/400x300?text=No+Image';
  
  return (
    <Link
      to={`/listings/${listing._id}`}
      className="group block bg-white rounded-2xl overflow-hidden shadow-sm card-hover h-full"
    >
      {/* Image container */}
      <div className="relative overflow-hidden aspect-[4/3]">
        <img
          src={imageUrl}
          alt={listing.title}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          loading="lazy"
        />
        
        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
        
        {/* Badge */}
        {listing.condition === 'new' && (
          <div className="absolute top-4 left-4 bg-gradient-to-r from-green-500 to-green-600 text-white px-3 py-1 rounded-full text-xs font-semibold shadow-lg">
            NEW
          </div>
        )}
        
        {/* Favorite button */}
        <button
          className="absolute top-4 right-4 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all hover:scale-110"
          onClick={(e) => {
            e.preventDefault();
            // Add to favorites logic
          }}
        >
          <svg
            className="w-5 h-5 text-red-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
        </button>
        
        {/* Price tag */}
        <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-xl shadow-lg">
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold text-gray-900">₹{listing.pricePerDay}</span>
            <span className="text-sm text-gray-600">/day</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Title */}
        <h3 className="text-lg font-bold mb-2 group-hover:text-blue-600 transition-colors line-clamp-2">
          {listing.title}
        </h3>
        
        {/* Description */}
        {listing.description && (
          <p className="text-gray-600 text-sm mb-4 line-clamp-2 leading-relaxed">
            {listing.description}
          </p>
        )}
        
        {/* Category tag */}
        {listing.category && (
          <span className="inline-block px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-medium mb-4">
            {listing.category}
          </span>
        )}
        
        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          {/* Owner info */}
          {listing.ownerId && (
            <div className="flex items-center gap-2">
              {listing.ownerId.avatar ? (
                <img
                  src={listing.ownerId.avatar}
                  alt={listing.ownerId.name}
                  className="w-8 h-8 rounded-full object-cover border-2 border-gray-200"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                  {listing.ownerId.name?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <span className="text-sm text-gray-700 font-medium">
                {listing.ownerId.name || 'User'}
              </span>
            </div>
          )}
          
          {/* Rating */}
          {listing.avgRating && (
            <div className="flex items-center gap-1">
              <svg
                className="w-4 h-4 text-yellow-400"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="text-sm font-semibold text-gray-700">
                {listing.avgRating.toFixed(1)}
              </span>
              <span className="text-xs text-gray-500">
                ({listing.totalReviews || 0})
              </span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
