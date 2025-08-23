import React, { useState, useEffect, useRef } from 'react';
import './Carousel.css';

const Carousel = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const carouselRef = useRef(null);
  const dragStateRef = useRef({ isDown: false, startX: 0, lastX: 0 });

  // Sample images - you can replace these with your actual images
  const images = [
    {
      id: 1,
      src: '/public/Bouquet/CenterGold.svg', // Replace with your image paths
      alt: 'Landscape with mountains and sunset',
      title: 'Mountain Landscape'
    },
    {
      id: 2,
      src: '/public/Bouquet/BlueFlower.svg', // Replace with your image paths
      alt: 'Reflective monolith in water',
      title: 'Mystical Monolith'
    },
    {
      id: 3,
      src: '/public/Bouquet/LightBlueFlower.svg', // Replace with your image paths
      alt: 'Astronaut in purple forest',
      title: 'Cosmic Forest'
    },
    {
      id: 4,
      src: '/public/Bouquet/VioletFlower.svg', // Replace with your image paths
      alt: 'Futuristic sports car',
      title: 'Future Car'
    },
    {
      id: 5,
      src: '/public/Bouquet/CenterGold.svg', // Replace with your image paths
      alt: 'Portrait with platinum hair',
      title: 'Portrait'
    }
  ];

  const nextSlide = () => {
    if (!isTransitioning) {
      setIsTransitioning(true);
      setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
    }
  };

  const prevSlide = () => {
    if (!isTransitioning) {
      setIsTransitioning(true);
      setCurrentIndex((prevIndex) => 
        prevIndex === 0 ? images.length - 1 : prevIndex - 1
      );
    }
  };

  const goToSlide = (index) => {
    if (!isTransitioning && index !== currentIndex) {
      setIsTransitioning(true);
      setCurrentIndex(index);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsTransitioning(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [currentIndex]);

  // Disable auto-advance; slides change only via drag/click
  useEffect(() => {}, []);

  // Drag/Swipe handling
  const getClientX = (e) => (e.touches ? e.touches[0].clientX : e.clientX);

  const handlePointerDown = (e) => {
    const x = getClientX(e);
    dragStateRef.current.isDown = true;
    dragStateRef.current.startX = x;
    dragStateRef.current.lastX = x;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current.isDown) return;
    // Prevent page scrolling on touch while dragging the carousel
    if (e.cancelable) e.preventDefault();
    dragStateRef.current.lastX = getClientX(e);
  };

  const handlePointerUp = () => {
    if (!dragStateRef.current.isDown) return;
    const delta = dragStateRef.current.lastX - dragStateRef.current.startX;
    dragStateRef.current.isDown = false;
    setIsDragging(false);
    const threshold = 40; // minimal swipe distance
    if (Math.abs(delta) >= threshold) {
      // Drag left should move carousel left (previous)
      if (delta < 0) prevSlide(); else nextSlide();
    }
  };

  // Function to get visible slides with proper looping for 5 cards
  const getVisibleSlides = () => {
    const slides = [];
    const totalImages = images.length;
    
    for (let i = 0; i < 5; i++) {
      const imageIndex = (currentIndex + i - 2 + totalImages) % totalImages;
      slides.push({
        ...images[imageIndex],
        offset: i - 2, // -2, -1, 0, 1, 2
        originalIndex: imageIndex
      });
    }
    
    return slides;
  };

  return (
    <div className="carousel-container">
      <div
        className="carousel-wrapper"
        ref={carouselRef}
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
      >
        <div className="carousel-track">
          {getVisibleSlides().map((slide, index) => {
            const isActive = slide.offset === 0;
            
            return (
              <div
                key={`${slide.id}-${slide.originalIndex}-${index}`}
                className={`carousel-slide ${isActive ? 'active' : ''}`}
                style={{
                  '--offset': slide.offset,
                  '--z-index': 5 - Math.abs(slide.offset)
                }}
                onClick={() => goToSlide(slide.originalIndex)}
              >
                <div className="slide-content">
                  <img 
                    src={slide.src} 
                    alt={slide.alt}
                    className="slide-image"
                  />
                  <div className="slide-overlay">
                    <h3>{slide.title}</h3>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Carousel;
