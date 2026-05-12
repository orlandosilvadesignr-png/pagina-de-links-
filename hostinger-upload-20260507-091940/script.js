const supportsFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const canUseMotionEffects = supportsFinePointer;

function rafThrottle(callback) {
  let ticking = false;
  let latestArgs;

  return (...args) => {
    latestArgs = args;

    if (ticking) {
      return;
    }

    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      callback(...latestArgs);
    });
  };
}

if (canUseMotionEffects) {
  document.querySelectorAll(".magnetic-link").forEach((button) => {
    button.addEventListener("pointermove", rafThrottle((event) => {
      const rect = button.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      button.style.transform = `translate(${x * 0.025}px, ${y * 0.045}px) translateY(-2px)`;
    }));

    button.addEventListener("pointerleave", () => {
      button.style.transform = "";
    });
  });

  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", rafThrottle((event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${y * -5}deg) rotateY(${x * 5}deg)`;
    }));

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });

  document.querySelectorAll(".project-card, .work-card, .service-card, .number-card").forEach((card) => {
    card.addEventListener("pointermove", rafThrottle((event) => {
      const rect = card.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty("--mouse-x", `${x}%`);
      card.style.setProperty("--mouse-y", `${y}%`);

      if (card.classList.contains("project-card") || card.classList.contains("work-card")) {
        const tiltX = ((event.clientX - rect.left) / rect.width - 0.5) * 3.2;
        const tiltY = ((event.clientY - rect.top) / rect.height - 0.5) * -3.2;
        card.style.setProperty("--tilt-x", `${tiltX}deg`);
        card.style.setProperty("--tilt-y", `${tiltY}deg`);
      }
    }));

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  });
}

const workCarousel = document.querySelector("[data-work-carousel]");
const workPrev = document.querySelector("[data-work-prev]");
const workNext = document.querySelector("[data-work-next]");

if (workCarousel) {
  const workCards = [...workCarousel.querySelectorAll(".work-card")];

  const updateActiveWorkCard = () => {
    const carouselRect = workCarousel.getBoundingClientRect();
    const carouselCenter = carouselRect.left + carouselRect.width / 2;
    let activeIndex = 0;
    let smallestDistance = Number.POSITIVE_INFINITY;

    if (workCarousel.scrollLeft < 8) {
      workCards.forEach((card, index) => {
        card.classList.toggle("is-active", index === 0);
        card.classList.toggle("is-before", false);
        card.classList.toggle("is-after", index > 0);
      });
      return;
    }

    workCards.forEach((card, index) => {
      const rect = card.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const distance = Math.abs(carouselCenter - cardCenter);

      if (distance < smallestDistance) {
        smallestDistance = distance;
        activeIndex = index;
      }
    });

    workCards.forEach((card, index) => {
      card.classList.toggle("is-active", index === activeIndex);
      card.classList.toggle("is-before", index < activeIndex);
      card.classList.toggle("is-after", index > activeIndex);
    });
  };

  const scrollWork = (direction) => {
    const activeCard = workCarousel.querySelector(".work-card.is-active");
    const step = activeCard ? activeCard.getBoundingClientRect().width * 0.72 : workCarousel.clientWidth * 0.52;

    workCarousel.scrollBy({
      left: direction * step,
      behavior: "smooth",
    });
  };

  workPrev?.addEventListener("click", () => scrollWork(-1));
  workNext?.addEventListener("click", () => scrollWork(1));
  const updateActiveWorkCardThrottled = rafThrottle(updateActiveWorkCard);

  workCarousel.addEventListener("scroll", updateActiveWorkCardThrottled, { passive: true });
  window.addEventListener("resize", updateActiveWorkCard);

  let isDraggingWork = false;
  let workDidDrag = false;
  let startX = 0;
  let startScroll = 0;

  workCarousel.addEventListener("pointerdown", (event) => {
    isDraggingWork = true;
    workDidDrag = false;
    startX = event.clientX;
    startScroll = workCarousel.scrollLeft;
    workCarousel.classList.add("is-dragging");
    workCarousel.setPointerCapture(event.pointerId);
  });

  workCarousel.addEventListener("pointermove", (event) => {
    if (!isDraggingWork) {
      return;
    }

    event.preventDefault();
    workDidDrag = workDidDrag || Math.abs(event.clientX - startX) > 6;
    workCarousel.scrollLeft = startScroll - (event.clientX - startX);
    updateActiveWorkCardThrottled();
  });

  const stopDraggingWork = (event) => {
    if (!isDraggingWork) {
      return;
    }

    isDraggingWork = false;
    workCarousel.classList.remove("is-dragging");

    if (workCarousel.hasPointerCapture(event.pointerId)) {
      workCarousel.releasePointerCapture(event.pointerId);
    }
  };

  workCarousel.addEventListener("pointerup", stopDraggingWork);
  workCarousel.addEventListener("pointercancel", stopDraggingWork);
  workCarousel.addEventListener("pointerleave", stopDraggingWork);
  workCarousel.addEventListener(
    "click",
    (event) => {
      if (workDidDrag) {
        event.preventDefault();
      }
    },
    true
  );

  updateActiveWorkCard();
}

if (canUseMotionEffects) {
  window.addEventListener("pointermove", rafThrottle((event) => {
    const x = (event.clientX / window.innerWidth) * 100;
    const y = (event.clientY / window.innerHeight) * 100;
    document.documentElement.style.setProperty("--page-mouse-x", `${x}%`);
    document.documentElement.style.setProperty("--page-mouse-y", `${y}%`);
  }), { passive: true });
}

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
      }
    });
  },
  { threshold: 0.14 }
);

document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

if (window.lucide) {
  window.lucide.createIcons();
}
