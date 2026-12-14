export interface Messages {
  meta: {
    siteTitle: string;
    defaultTitle: string;
    titleTemplate: string;
    defaultDescription: string;
    ogLocale: string;
    skipToContent: string;
  };
  brand: {
    tagline: string;
    workingBrandNote: string;
    demoDisclaimer: string;
    demoContactNotice: string;
    operatorRegion: string;
  };
  country: {
    label: string;
    selectCountry: string;
    tunisia: string;
    comingSoon: string;
    activeBadge: string;
    plannedBadge: string;
  };
  nav: {
    explore: string;
    tours: string;
    destinations: string;
    experiences: string;
    sahara: string;
    vip: string;
    collections: string;
    buildTrip: string;
    saved: string;
    manageBooking: string;
    bookingsShort: string;
    book: string;
    bookExcursion: string;
    allCities: string;
    primaryCity: string;
    activeDepartureCity: string;
    switchDepartureCity: string;
    preferredDepartureCity: string;
    preferredDepartureHint: string;
    fromPrefix: string;
    toursFromCity: string;
    openMenu: string;
    closeMenu: string;
    exploreTunisia: string;
    yourJourney: string;
    departureCities: string;
    aboutOperations: string;
    contact: string;
    faq: string;
    terms: string;
    languageLabel: string;
    switchLanguageLabel: string;
    mobileHints: {
      tours: string;
      experiences: string;
      sahara: string;
      vip: string;
      collections: string;
      buildTrip: string;
    };
  };
  footer: {
    descriptionSuffix: string;
    slogan: string;
    manifesto: string;
    exploreTitle: string;
    citiesTitle: string;
    collectionsTitle: string;
    supportTitle: string;
    contactPending: string;
    previewInquiryLink: string;
    languagesTitle: string;
    activeStatus: string;
    soonStatus: string;
    copyrightSuffix: string;
    fromCityPrefix: string;
    links: {
      allTours: string;
      saharaDesert: string;
      experiences: string;
      vipExperiences: string;
      buildYourTrip: string;
      vipCustomQuotes: string;
      allCollections: string;
      summerInTunisia: string;
      beyondSummer: string;
      vipCollection: string;
      perfectHotelHoliday: string;
      culturalHistorical: string;
      mediterraneanCoastal: string;
      familyExcursions: string;
      manageBookings: string;
      savedWishlist: string;
      allDepartureCities: string;
      aboutOperations: string;
      contactInquiries: string;
      faq: string;
      terms: string;
    };
  };
  home: {
    hero: {
      eyebrow: string;
      headline: string;
      subheadline: string;
      primaryCta: string;
      secondaryCta: string;
      trustNote: string;
    };
    search: {
      departureCityLabel: string;
      anyCity: string;
      categoryLabel: string;
      anyCategory: string;
      seasonLabel: string;
      allSeasons: string;
      dateLabel: string;
      selectDate: string;
      searchBtn: string;
      quickDurationLabel: string;
      quickDurations: {
        short: string;
        halfDay: string;
        fullDay: string;
        sahara: string;
      };
    };
    shortExperiences: {
      eyebrow: string;
      title: string;
      subtitle: string;
      cta: string;
      viewCollectionCta: string;
    };
    manifesto: {
      eyebrow: string;
      title: string;
      body: string;
      highlight: string;
    };
    featured: {
      eyebrow: string;
      title: string;
      subtitle: string;
      viewAllCta: string;
    };
    vipSection: {
      eyebrow: string;
      title: string;
      subtitle: string;
      standardTitle: string;
      standardBody: string;
      vipTitle: string;
      vipBody: string;
      ctaExploreVip: string;
      ctaRequestVip: string;
    };
    categories: {
      eyebrow: string;
      title: string;
      subtitle: string;
      exploreCategory: string;
    };
    seasonal: {
      eyebrow: string;
      title: string;
      subtitle: string;
      summerTitle: string;
      summerSubtitle: string;
      offSeasonTitle: string;
      offSeasonSubtitle: string;
      allYearBadge: string;
      exploreSummer: string;
      exploreOffSeason: string;
    };
    destinations: {
      eyebrow: string;
      title: string;
      subtitle: string;
      mapTitle: string;
      viewCityCta: string;
      primaryBadge: string;
      discoveryEyebrow: string;
      discoveryTitle: string;
      discoveryCta: string;
      departuresLabel: string;
      selectCityHint: string;
    };
    saharaSpotlight: {
      eyebrow: string;
      title: string;
      subtitle: string;
      cta: string;
    };
    collections: {
      eyebrow: string;
      title: string;
      subtitle: string;
      viewAllCta: string;
      viewCollectionCta: string;
    };
    howItWorks: {
      eyebrow: string;
      title: string;
      steps: { step: string; title: string; body: string }[];
    };
    faq: {
      eyebrow: string;
      title: string;
      viewAllCta: string;
      items: { id: string; title: string; meta: string; content: string }[];
    };
    finalCta: {
      eyebrow: string;
      title: string;
      subtitle: string;
      primaryCta: string;
      secondaryCta: string;
    };
  };
  catalogue: {
    title: string;
    subtitle: string;
    filtersTitle: string;
    clearFilters: string;
    searchLabel: string;
    searchPlaceholder: string;
    departureCityLabel: string;
    allCities: string;
    categoryLabel: string;
    allCategories: string;
    seasonLabel: string;
    allSeasons: string;
    dateLabel: string;
    durationLabel: string;
    allDurations: string;
    durationOptions: {
      short: string;
      halfDay: string;
      fullDay: string;
      multiDay: string;
      twoDay: string;
      threePlusDays: string;
    };
    formatLabel: string;
    allFormats: string;
    standardOption: string;
    vipOption: string;
    familyFriendlyOnly: string;
    maxPriceLabel: string;
    anyPrice: string;
    sortLabel: string;
    sortOptions: {
      featured: string;
      priceAsc: string;
      priceDesc: string;
      durationAsc: string;
      durationDesc: string;
    };
    resultsFound: string;
    noResultsTitle: string;
    noResultsBody: string;
    showFilters: string;
    hideFilters: string;
    applyFilters: string;
    contradictionNoticeTitle: string;
  };
  tourCard: {
    from: string;
    onRequest: string;
    priceOnRequest: string;
    perPerson: string;
    save: string;
    saved: string;
    viewDetails: string;
    availableFromCity: string;
    notFromCity: string;
    summerBadge: string;
    peakSummerBadge: string;
    offSeasonBadge: string;
    allYearBadge: string;
    multiDayBadge: string;
    familyBadge: string;
    childFrom: string;
    childDiscountBadge: string;
    instantConfirmation: string;
    requestConfirmation: string;
    vipBadge: string;
    standardAndVip: string;
  };
  tourDetail: {
    breadcrumbTours: string;
    dayAtGlance: string;
    quickFactsTitle: string;
    duration: string;
    departureReturn: string;
    departureCity: string;
    languages: string;
    difficulty: string;
    difficultyLevels: {
      easy: string;
      moderate: string;
      active: string;
    };
    groupType: string;
    seasonAvailability: string;
    weatherDependency: string;
    weatherLevels: {
      low: string;
      moderate: string;
      high: string;
    };
    galleryTitle: string;
    viewAllPhotos: string;
    closeLightbox: string;
    previousPhoto: string;
    nextPhoto: string;
    photoOf: string;
    overviewTitle: string;
    highlightsTitle: string;
    itineraryTitle: string;
    routeMapTitle: string;
    includedTitle: string;
    excludedTitle: string;
    goodToKnowTitle: string;
    optionalExtrasTitle: string;
    cancellationTitle: string;
    faqTitle: string;
    relatedTitle: string;
    verificationSampleNotice: string;
    bookingPanel: {
      selectDepartureCity: string;
      selectDate: string;
      selectOption: string;
      standardOption: string;
      vipOption: string;
      participants: string;
      adults: string;
      children: string;
      infants: string;
      childAges: string;
      childDiscountNote: string;
      adultAgeHint: string;
      childAgeHint: string;
      optionalExtras: string;
      totalLabel: string;
      depositLabel: string;
      priceOnRequestNote: string;
      reserveNow: string;
      requestVipQuote: string;
      addToTripBuilder: string;
      checkAvailability: string;
      availableStatus: string;
      unavailableStatus: string;
      nextAvailableDates: string;
      selectNextDate: string;
      pickupZonesTitle: string;
      noPickupNeeded: string;
    };
  };
  terminology: {
    standardExperience: string;
    vipExperience: string;
    vipOption: string;
    standardOption: string;
    vipBooking: string;
    vipTransfer: string;
    requestVip: string;
    standardOrVip: string;
    priceOnRequest: string;
    sharedGroup: string;
    perPerson: string;
  };
  pricing: {
    from: string;
    perPerson: string;
    onRequest: string;
    discount: string;
    depositDueNow: string;
    remainingBalance: string;
    payLater: string;
    fullPayment: string;
    lowestAcrossCities: string;
    fromCityPrefix: string;
    noExcursionsSelected: string;
    illustrativeTripSubtotal: string;
    partialEstimateLabel: string;
    allOnRequestNote: string;
    partialEstimateNote: string;
    maxCapacityWarning: string;
    minParticipantsWarning: string;
    childDiscountBadge: string;
    childAgeRange: string;
    adultAgeRange: string;
    childRateRule: string;
  };
  availability: {
    available: string;
    unavailable: string;
    invalidDate: string;
    pastDate: string;
    outOfSeason: string;
    blackoutDate: string;
    dayNotOperated: string;
    minAdvanceNotMet: string;
    maxAdvanceExceeded: string;
    cityNotSupported: string;
    soldOut: string;
    onRequest: string;
    toBeConfirmed: string;
    instantConfirmation: string;
    operatorConfirmationRequired: string;
    seasons: {
      all: string;
      spring: string;
      summer: string;
      "peak-summer": string;
      autumn: string;
      winter: string;
    };
    seasonShort: {
      all: string;
      spring: string;
      summer: string;
      "peak-summer": string;
      autumn: string;
      winter: string;
    };
    seasonalBadges: {
      spring: string;
      summer: string;
      peakSummer: string;
      autumn: string;
      winter: string;
      offSeason: string;
      allYear: string;
    };
    suitability: {
      ideal: string;
      available: string;
      heatCaution: string;
      outOfSeason: string;
    };
  };
  booking: {
    statuses: {
      confirmed: string;
      pendingConfirmation: string;
      onRequest: string;
      cancelled: string;
      completed: string;
    };
    paymentStatuses: {
      paid: string;
      depositPaid: string;
      payOnArrival: string;
      onRequestQuote: string;
      pending: string;
      refunded: string;
      cancelled: string;
    };
    paymentModes: {
      full: string;
      deposit: string;
      payLater: string;
    };
    manage: {
      title: string;
      subtitle: string;
      lookupTitle: string;
      lookupSubtitle: string;
      referenceLabel: string;
      referencePlaceholder: string;
      emailOrLastNameLabel: string;
      emailOrLastNamePlaceholder: string;
      lookupBtn: string;
      showAllDemoBtn: string;
      resetDemoBtn: string;
      notFoundMsg: string;
      bookingsListTitle: string;
      rescheduleTitle: string;
      rescheduleDateLabel: string;
      confirmRescheduleBtn: string;
      cancelBookingBtn: string;
      confirmCancelBtn: string;
      viewVoucherBtn: string;
      demoSeedBadge: string;
    };
    voucher: {
      notFoundTitle: string;
      notFoundDesc: string;
      manageLookupBtn: string;
      browseToursBtn: string;
      bannerOnRequest: string;
      bannerPending: string;
      bannerCancelled: string;
      bannerConfirmed: string;
      descOnRequest: string;
      descCancelled: string;
      descConfirmed: string;
      demoBannerTitle: string;
      demoBannerSubtitle: string;
      referenceLabel: string;
      voucherRefLabel: string;
      previewNotice: string;
      viewItinerary: string;
      schedulePickupTitle: string;
      travelDate: string;
      departureReturn: string;
      departureCity: string;
      pickupZone: string;
      hotelAddress: string;
      leadTravellerTitle: string;
      leadGuest: string;
      email: string;
      phone: string;
      nationality: string;
      participants: string;
      specialRequests: string;
      paymentBreakdownTitle: string;
      excursionBase: string;
      optionalExtrasNone: string;
      totalValue: string;
      discountLabel: string;
      paymentMode: string;
      simulatedAmount: string;
      remainingBalance: string;
      demoTxnId: string;
      issuedOn: string;
      cancellationPolicyLabel: string;
      printBtn: string;
      downloadBtn: string;
      needChangesText: string;
      manageBtn: string;
      exploreMoreBtn: string;
      htmlTitlePrefix: string;
      htmlWatermark: string;
      htmlSubbrandExcursions: string;
      htmlOperatorContact: string;
    };
  };
  checkout: {
    stepper: {
      step1: string;
      step2: string;
      step3: string;
      step4: string;
      step5: string;
      step6: string;
      step7: string;
      steps7: {
        step1: string;
        step2: string;
        step3: string;
        step4: string;
        step5: string;
        step6: string;
        step7: string;
      };
    };
    promo: {
      label: string;
      placeholder: string;
      applyBtn: string;
      removeBtn: string;
      discountLabel: string;
      appliedNote: string;
      hint: string;
      invalidEmpty: string;
      invalidUnknown: string;
      invalidOnRequest: string;
      invalidMinTotal: string;
      invalidHotel5: string;
    };
    title: string;
    subtitle: string;
    noDraftTitle: string;
    noDraftBody: string;
    browseToursBtn: string;
    contactSectionTitle: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    whatsapp: string;
    nationality: string;
    pickupSectionTitle: string;
    pickupZoneLabel: string;
    hotelLabel: string;
    hotelPlaceholder: string;
    specialRequestsLabel: string;
    specialRequestsPlaceholder: string;
    travellersSectionTitle: string;
    adultLabel: string;
    childLabel: string;
    infantLabel: string;
    childDiscountNote: string;
    adultAgeHint: string;
    childAgeHint: string;
    paymentSectionTitle: string;
    payFullTitle: string;
    payFullDesc: string;
    payDepositTitle: string;
    payDepositDesc: string;
    payLaterTitle: string;
    payLaterDesc: string;
    onRequestSubmitDesc: string;
    summaryTitle: string;
    continueToPayment: string;
    submitQuoteRequest: string;
    validation: {
      firstNameRequired: string;
      lastNameRequired: string;
      emailRequired: string;
      emailInvalid: string;
      phoneRequired: string;
      hotelRequired: string;
      dateRequired: string;
      fixErrors: string;
    };
    paymentPage: {
      title: string;
      subtitle: string;
      demoNotice: string;
      simulateSuccessBtn: string;
      simulateFailureBtn: string;
      backToCheckoutBtn: string;
      cardHolderLabel: string;
      cardNumberLabel: string;
      expiryLabel: string;
      cvcLabel: string;
      cardHint: string;
      processing: string;
      failedNotice: string;
      retryBtn: string;
    };
  };
  destinations: {
    indexTitle: string;
    indexSubtitle: string;
    primaryHubBadge: string;
    excursionsCount: string;
    exploreHubCta: string;
    pickupZonesTitle: string;
    nearbyAttractionsTitle: string;
    faqTitle: string;
    departuresFromTitle: string;
    setActiveHubBtn: string;
    activeHubConfirmed: string;
    mapTitle: string;
    airportTransferTitle: string;
  };
  collections: {
    indexTitle: string;
    indexSubtitle: string;
    filterAll: string;
    filterEditorial: string;
    filterPackage: string;
    excursionsInCollection: string;
    idealForLabel: string;
    recommendedHubLabel: string;
    viewCollectionCta: string;
    backToCollections: string;
    plannerTitle: string;
    plannerSubtitle: string;
    addAllToTripBtn: string;
    addedToTripNotice: string;
  };
  experiences: {
    indexTitle: string;
    indexSubtitle: string;
    pacingLabel: string;
    idealForLabel: string;
    seasonalLabel: string;
    featuredCollectionLabel: string;
    viewToursCta: string;
    backToExperiences: string;
  };
  sahara: {
    eyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    heroCta: string;
    compareTitle: string;
    compareSubtitle: string;
    terrainLabel: string;
    highlightLabel: string;
    bestForLabel: string;
    routesLabel: string;
    departureCoverageTitle: string;
    departureCoverageSubtitle: string;
    toursTitle: string;
    toursSubtitle: string;
    routeMapTitle: string;
  };
  vip: {
    eyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    heroCtaBrowse: string;
    heroCtaEnquire: string;
    comparisonTitle: string;
    comparisonSubtitle: string;
    standardColumnTitle: string;
    vipColumnTitle: string;
    featureColumnTitle: string;
    comparisonRows: { feature: string; standard: string; vip: string }[];
    fleetTitle: string;
    fleetSubtitle: string;
    fleetPoints: { title: string; body: string }[];
    transferTitle: string;
    transferSubtitle: string;
    toursTitle: string;
    toursSubtitle: string;
    enquiryTitle: string;
    enquirySubtitle: string;
  };
  tripBuilder: {
    title: string;
    subtitle: string;
    tabs: {
      itinerary: string;
      quote: string;
      transfer: string;
    };
    addTourLabel: string;
    dateLabel: string;
    departureCityLabel: string;
    variantLabel: string;
    travellersLabel: string;
    addItemBtn: string;
    itineraryTitle: string;
    emptyItineraryTitle: string;
    emptyItineraryBody: string;
    conflictsTitle: string;
    conflictSuggestionsLabel: string;
    applySuggestionBtn: string;
    removeBtn: string;
    tripSummaryTitle: string;
    requestCustomQuoteBtn: string;
    customQuoteForm: {
      preferredStartDate: string;
      durationDays: string;
      styleLabel: string;
      styleOptions: {
        vipCustom: string;
        vipStandard: string;
        smallGroup: string;
        family: string;
      };
      budgetLabel: string;
      budgetOptions: {
        essential: string;
        comfort: string;
        signature: string;
        bespoke: string;
      };
      interestsLabel: string;
      notesLabel: string;
      submitBtn: string;
      successTitle: string;
      successBody: string;
      referenceLabel: string;
    };
    transferForm: {
      directionLabel: string;
      directions: {
        airportToHotel: string;
        hotelToAirport: string;
        vipTransfer: string;
      };
      airportLabel: string;
      airportPlaceholder: string;
      destinationLabel: string;
      destinationPlaceholder: string;
      dateLabel: string;
      timeLabel: string;
      adultsLabel: string;
      childrenLabel: string;
      luggageLabel: string;
      flightLabel: string;
      customerNameLabel: string;
      emailLabel: string;
      phoneLabel: string;
      notesLabel: string;
      submitBtn: string;
      successTitle: string;
      successBody: string;
      referenceLabel: string;
    };
  };
  saved: {
    title: string;
    subtitle: string;
    savedToursTitle: string;
    savedCollectionsTitle: string;
    emptyTitle: string;
    emptyBody: string;
    browseToursBtn: string;
    clearAllBtn: string;
    removeBtn: string;
  };
  contact: {
    title: string;
    subtitle: string;
    tabs: {
      general: string;
      vip: string;
      transfer: string;
    };
    operatorNoticeTitle: string;
    form: {
      nameLabel: string;
      emailLabel: string;
      phoneLabel: string;
      departureCityLabel: string;
      subjectLabel: string;
      messageLabel: string;
      submitBtn: string;
      successTitle: string;
      successBody: string;
    };
    directChannelsTitle: string;
  };
  about: {
    eyebrow: string;
    title: string;
    subtitle: string;
    principlesTitle: string;
    storyEyebrow: string;
    storyTitle: string;
    hubsTitle: string;
    hubsSubtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    noMatches: string;
  };
  terms: {
    eyebrow: string;
    title: string;
    subtitle: string;
    demoNoticeTitle: string;
    tiersTitle: string;
    colType: string;
    colWindow: string;
    colNote: string;
  };
  common: {
    loading: string;
    errorTitle: string;
    retry: string;
    backHome: string;
    close: string;
    cancel: string;
    confirm: string;
    save: string;
    saved: string;
    remove: string;
    edit: string;
    yes: string;
    no: string;
    adults: string;
    children: string;
    infants: string;
    departureHub: string;
    bookNow: string;
    requestQuote: string;
    learnMore: string;
    viewAll: string;
    quickStop: string;
  };
}

export const enMessages: Messages = {
  meta: {
    siteTitle: "adaymore",
    defaultTitle: "adaymore — Make more of every day.",
    titleTemplate: "%s | adaymore",
    defaultDescription:
      "Curated standard small-group and VIP excursions across Tunisia departing from Monastir, Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.",
    ogLocale: "en_US",
    skipToContent: "Skip to content",
  },
  brand: {
    tagline: "Make more of every day.",
    workingBrandNote:
      "adaymore is a preview platform for curated Mediterranean excursions and VIP journeys, prepared with a local excursion team in Tunisia.",
    demoDisclaimer:
      "Preview mode: illustrative schedules, seasonal availability, and prices remain subject to confirmation by our local Tunisia operator. Requests and bookings are saved only in your browser.",
    demoContactNotice:
      "Direct phone, email, and WhatsApp details will be published once confirmed by our local operator in Tunisia. Please use the preview inquiry form in the meantime.",
    operatorRegion: "Tunisia",
  },
  country: {
    label: "Country",
    selectCountry: "Select country",
    tunisia: "Tunisia",
    comingSoon: "More Mediterranean destinations coming soon",
    activeBadge: "Active",
    plannedBadge: "Coming soon",
  },
  nav: {
    explore: "Explore",
    tours: "Explore Tours",
    destinations: "Destinations",
    experiences: "Experiences",
    sahara: "Sahara",
    vip: "VIP",
    collections: "Collections",
    buildTrip: "Build Your Trip",
    saved: "Saved",
    manageBooking: "Manage Booking",
    bookingsShort: "Bookings",
    book: "Book",
    bookExcursion: "Book an Excursion",
    allCities: "All cities",
    primaryCity: "Primary city",
    activeDepartureCity: "Active departure city",
    switchDepartureCity: "Switch departure city",
    preferredDepartureCity: "Preferred Departure City",
    preferredDepartureHint:
      "Updates starting prices and pickup schedules across tours.",
    fromPrefix: "From",
    toursFromCity: "Tours from",
    openMenu: "Open navigation menu",
    closeMenu: "Close navigation menu",
    exploreTunisia: "Explore Tunisia",
    yourJourney: "Your Journey",
    departureCities: "Departure Cities",
    aboutOperations: "About & Operations",
    contact: "Contact",
    faq: "FAQ",
    terms: "Terms & Cancellations",
    languageLabel: "Language",
    switchLanguageLabel: "Switch language",
    mobileHints: {
      tours: "Full catalogue",
      experiences: "By interest",
      sahara: "Desert journeys",
      vip: "Tailored pace",
      collections: "Curated edits",
      buildTrip: "Custom & transfers",
    },
  },
  footer: {
    descriptionSuffix:
      "Direct local departures from Monastir, Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.",
    slogan: "Make more of every day.",
    manifesto:
      "Built for effortless hotel holidays — curated half-day escapes, coastal sails, and 2-day Sahara journeys without losing your poolside calm.",
    exploreTitle: "Explore",
    citiesTitle: "Departure Cities",
    collectionsTitle: "Collections",
    supportTitle: "Support & Booking",
    contactPending: "Direct operator contact details pending confirmation.",
    previewInquiryLink: "Preview inquiry form",
    languagesTitle: "Languages",
    activeStatus: "· Active",
    soonStatus: "· Soon",
    copyrightSuffix: "All rights reserved. Preview platform.",
    fromCityPrefix: "From",
    links: {
      allTours: "All Excursions",
      saharaDesert: "Sahara & Desert",
      experiences: "Experiences",
      vipExperiences: "VIP Experiences",
      buildYourTrip: "Build Your Trip",
      vipCustomQuotes: "VIP & Custom Quotes",
      allCollections: "All Curated Collections",
      summerInTunisia: "Summer in Tunisia",
      beyondSummer: "Tunisia Beyond Summer",
      vipCollection: "The VIP Collection",
      perfectHotelHoliday: "Perfect for Your Hotel Holiday",
      culturalHistorical: "Cultural & Historical",
      mediterraneanCoastal: "Mediterranean & Coastal",
      familyExcursions: "Family Excursions",
      manageBookings: "Manage My Bookings",
      savedWishlist: "Saved Wishlist",
      allDepartureCities: "All Departure Cities",
      aboutOperations: "About & Operations",
      contactInquiries: "Contact & Inquiries",
      faq: "Frequently Asked Questions",
      terms: "Terms & Cancellations",
    },
  },
  home: {
    hero: {
      eyebrow: "adaymore Tunisia · Curated Local Excursions",
      headline: "Make more of every day.",
      subheadline:
        "Discover extraordinary places, enjoy authentic local experiences and make unforgettable memories — with plenty of time left to relax.",
      primaryCta: "Explore Excursions",
      secondaryCta: "VIP Experiences",
      trustNote:
        "Clear prices per person · Standard and VIP options · Hotel pickup where available",
    },
    search: {
      departureCityLabel: "Departure city",
      anyCity: "All departure cities",
      categoryLabel: "Experience type",
      anyCategory: "All experiences",
      seasonLabel: "Season",
      allSeasons: "All seasons",
      dateLabel: "Travel date",
      selectDate: "Select date",
      searchBtn: "Search Excursions",
      quickDurationLabel: "Quick duration filter",
      quickDurations: {
        short: "1–3 Hours",
        halfDay: "Half Day",
        fullDay: "Full Day",
        sahara: "Two-Day Sahara",
      },
    },
    shortExperiences: {
      eyebrow: "Short & Half-Day Escapes",
      title: "A little adventure. Plenty of time to relax.",
      subtitle:
        "You don't need to give up a whole resort day to experience Tunisia. Choose 2.5 to 5-hour outings — from Monastir's Ribat and Sahel olive-grove quads to afternoon catamaran sails — and be back in time for dinner.",
      cta: "Browse Half-Day Outings",
      viewCollectionCta: "Perfect for Your Hotel Holiday",
    },
    manifesto: {
      eyebrow: "The Hotel Holiday Manifesto",
      title: "Unhurried days between coastline and heritage.",
      body: "A great holiday leaves space to breathe. Every adaymore itinerary is timed around real hotel breakfasts, coastal distances, and golden-hour returns — whether you choose a 2.5-hour catamaran sail, a half-day Roman arena walk, or a 2-day Sahara crossing.",
      highlight: "Pickup from your resort lobby · Back in time to unwind",
    },
    featured: {
      eyebrow: "Featured Itineraries",
      title: "Curated Departures Across Tunisia",
      subtitle:
        "Balanced routes anchored in Monastir and five companion coastal and capital cities.",
      viewAllCta: "View All Excursions",
    },
    vipSection: {
      eyebrow: "Two Ways to Travel",
      title: "Your journey. Your way.",
      subtitle:
        "Choose a shared Standard Experience or a more personal VIP Experience. Both are priced per person.",
      standardTitle: "Standard Experience",
      standardBody:
        "Small-group coach or boat departures with licensed local guides, fixed pickup windows, and per-person pricing.",
      vipTitle: "VIP Experience",
      vipBody:
        "A more personal day, with arrangements shaped around your preferences and confirmed with your booking.",
      ctaExploreVip: "Explore VIP Experiences",
      ctaRequestVip: "Request a VIP Experience",
    },
    categories: {
      eyebrow: "Browse by Interest",
      title: "Five Ways to Discover Tunisia",
      subtitle:
        "Heritage monuments, 2-day desert crossings, turquoise islands, coastal trails, and family-friendly outings.",
      exploreCategory: "Explore",
    },
    seasonal: {
      eyebrow: "Seasonal Guidance",
      title: "Tunisia Through the Seasons",
      subtitle:
        "See what shines in high summer and why autumn, winter, and spring unlock Tunisia's heritage and Sahara landscapes.",
      summerTitle: "Summer Experiences",
      summerSubtitle:
        "Kuriat Islands sailings, catamaran breezes, and shallow-water family swims during the warm Mediterranean months (Jun–Aug).",
      offSeasonTitle: "Autumn, Winter & Spring Experiences",
      offSeasonSubtitle:
        "Mild temperatures for El Jem, Kairouan, Carthage, Dougga, Zaghouan ridges, and 2-day Sahara crossings (Sep–May).",
      allYearBadge: "Available All Year",
      exploreSummer: "Explore Summer Excursions",
      exploreOffSeason: "Explore Off-Season Routes",
    },
    destinations: {
      eyebrow: "Six Departure Cities",
      title: "Departures From Where You Stay",
      subtitle:
        "Select your coastal resort or capital base to inspect local pickup windows and tailored starting prices.",
      mapTitle: "Tunisia Departure Cities Map",
      viewCityCta: "Explore departures from",
      primaryBadge: "Primary Departure City",
      discoveryEyebrow: "Interactive Discovery Map",
      discoveryTitle: "Select a departure city on the map",
      discoveryCta: "Explore Experiences",
      departuresLabel: "Excursions available",
      selectCityHint:
        "Click or tap any coastal city to preview local departures",
    },
    saharaSpotlight: {
      eyebrow: "Overnight Desert Crossings",
      title: "2-Day Sahara Expeditions Built for Coastal Stays",
      subtitle:
        "Reach Matmata troglodyte hills, Douz dunes, Ksar Ghilane thermal springs, and Chott El Jerid without exhausting single-day drives.",
      cta: "Compare Sahara Routes",
    },
    collections: {
      eyebrow: "Curated Collections",
      title: "Handpicked Routes & Holiday Blueprints",
      subtitle:
        "Editorial themes and ready-to-plan multi-day frameworks crafted around real Tunisian travel rhythms.",
      viewAllCta: "View All Collections",
      viewCollectionCta: "Explore Collection",
    },
    howItWorks: {
      eyebrow: "How It Works",
      title: "Plan With Clarity in Four Steps",
      steps: [
        {
          step: "01",
          title: "Pick your departure city",
          body: "Choose Monastir, Tunis, Hammamet, Mahdia, Sousse, or Port El Kantaoui to see relevant departures, pickup windows, and starting prices.",
        },
        {
          step: "02",
          title: "Check dates, seasons & format",
          body: "Filter by travel date or season, check illustrative operating schedules, and choose between Standard Experiences and VIP Options.",
        },
        {
          step: "03",
          title: "Review the route & inclusions",
          body: "Inspect the stop-by-stop itinerary, route map, included and excluded services, and any optional extras before deciding.",
        },
        {
          step: "04",
          title: "Save a preview booking or enquiry",
          body: "Walk through the demo booking checkout, request a VIP quote for custom dates, or combine excursions and transfers in Build Your Trip.",
        },
      ],
    },
    faq: {
      eyebrow: "Common Questions",
      title: "Practical Answers Before You Go",
      viewAllCta: "Read All FAQs",
      items: [
        {
          id: "faq-cities",
          title: "Which departure cities in Tunisia are supported?",
          meta: "Departure cities",
          content:
            "Excursions depart from six coastal and capital cities: Monastir (our primary Sahel departure city), Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui. Hotel, marina, or central pickup areas are listed on every itinerary.",
        },
        {
          id: "faq-seasons",
          title:
            "Which seasons can I travel, and do all excursions run year-round?",
          meta: "Seasons",
          content:
            "Cultural heritage tours, city walks, and 2-day Sahara crossings run across the year and are especially comfortable in autumn, winter, and spring. Sea and island excursions typically operate between April and October, weather permitting. Seasonal availability shown here is illustrative and subject to operator confirmation.",
        },
        {
          id: "faq-sahara",
          title: "How long are the Sahara desert excursions?",
          meta: "2-Day Sahara",
          content:
            "All Sahara excursions are designed as 2-day / 1-night journeys from your coastal stay, covering Matmata, Douz, Chott El Jerid, or Ksar Ghilane and returning to your hotel the next evening.",
        },
        {
          id: "faq-pricing",
          title:
            "How do Standard, VIP and on-request prices work?",
          meta: "Pricing",
          content:
            "Standard and VIP are both priced per person, and VIP costs more than the matching Standard Experience. Some experiences show Price on request and are quoted by the local operator.",
        },
        {
          id: "faq-preview",
          title: "Does this preview process live payments or real reservations?",
          meta: "Preview",
          content:
            "This preview demonstrates excursion browsing, date and seasonal availability checks, trip planning, and a local reservation walkthrough. No real card charges are made and requests are saved only in your browser until live operator channels are connected.",
        },
      ],
    },
    finalCta: {
      eyebrow: "Ready to Plan?",
      title: "Build Your Tunisia Itinerary or Request a VIP Experience",
      subtitle:
        "Combine half-day escapes, cultural classics and two-day Sahara adventures, or ask our local team for a VIP or transfer quote.",
      primaryCta: "Build Your Trip",
      secondaryCta: "Explore VIP Experiences",
    },
  },
  catalogue: {
    title: "Explore Tunisia Excursions",
    subtitle:
      "Filter by departure city, season, travel date, duration, or Standard vs VIP experience format.",
    filtersTitle: "Filter Excursions",
    clearFilters: "Reset filters",
    searchLabel: "Keyword search",
    searchPlaceholder: "El Jem, Sahara, Kuriat, quad...",
    departureCityLabel: "Departure city",
    allCities: "All departure cities",
    categoryLabel: "Category",
    allCategories: "All categories",
    seasonLabel: "Season",
    allSeasons: "All seasons",
    dateLabel: "Travel date",
    durationLabel: "Duration",
    allDurations: "Any duration",
    durationOptions: {
      short: "1–3 Hours",
      halfDay: "Half Day (up to 6h)",
      fullDay: "Full Day (6h+)",
      multiDay: "Multi-Day (2+ days)",
      twoDay: "2 Days / 1 Night",
      threePlusDays: "3+ Days Circuit",
    },
    formatLabel: "Experience format",
    allFormats: "Standard or VIP",
    standardOption: "Standard Experience",
    vipOption: "VIP Experience",
    familyFriendlyOnly: "Family-friendly only",
    maxPriceLabel: "Max starting price (EUR)",
    anyPrice: "Any price",
    sortLabel: "Sort by",
    sortOptions: {
      featured: "Recommended",
      priceAsc: "Price: low to high",
      priceDesc: "Price: high to low",
      durationAsc: "Duration: shortest first",
      durationDesc: "Duration: longest first",
    },
    resultsFound: "excursions matching your criteria",
    noResultsTitle: "No excursions match those exact filters",
    noResultsBody:
      "Try clearing your travel date, switching departure city, or expanding to all seasons to view available Tunisia routes.",
    showFilters: "Filters",
    hideFilters: "Hide filters",
    applyFilters: "Show results",
    contradictionNoticeTitle: "Date & Season Notice",
  },
  tourCard: {
    from: "From",
    onRequest: "On request",
    priceOnRequest: "Price on request",
    perPerson: "per person",
    save: "Save",
    saved: "Saved",
    viewDetails: "View Itinerary",
    availableFromCity: "Departs from",
    notFromCity: "Check departure city",
    summerBadge: "Summer",
    peakSummerBadge: "Peak Summer (Jul–Aug)",
    offSeasonBadge: "Autumn–Spring",
    allYearBadge: "Available All Year",
    multiDayBadge: "Multi-Day",
    familyBadge: "Family-friendly",
    childFrom: "Children 0–12:",
    childDiscountBadge: "Children up to 12 yrs: 50% off",
    instantConfirmation: "Instant confirmation",
    requestConfirmation: "Operator confirmation",
    vipBadge: "VIP Experience",
    standardAndVip: "Standard & VIP",
  },
  tourDetail: {
    breadcrumbTours: "Excursions",
    dayAtGlance: "Your day at a glance",
    quickFactsTitle: "Quick Facts",
    duration: "Duration",
    departureReturn: "Departure & return",
    departureCity: "Departure city",
    languages: "Guide languages",
    difficulty: "Activity level",
    difficultyLevels: {
      easy: "Easy",
      moderate: "Moderate",
      active: "Active",
    },
    groupType: "Experience format",
    seasonAvailability: "Seasonal window",
    weatherDependency: "Weather note",
    weatherLevels: {
      low: "Low weather sensitivity",
      moderate: "Moderate weather sensitivity",
      high: "High weather / sea sensitivity",
    },
    galleryTitle: "Photo Gallery",
    viewAllPhotos: "View all photos",
    closeLightbox: "Close gallery",
    previousPhoto: "Previous photo",
    nextPhoto: "Next photo",
    photoOf: "of",
    overviewTitle: "Experience Overview",
    highlightsTitle: "Key Highlights",
    itineraryTitle: "Route & Stop-by-Stop Itinerary",
    routeMapTitle: "Interactive Route Map",
    includedTitle: "What's Included",
    excludedTitle: "Not Included",
    goodToKnowTitle: "Practical Information & Good to Know",
    optionalExtrasTitle: "Optional Extras",
    cancellationTitle: "Cancellation Policy",
    faqTitle: "Frequently Asked Questions",
    relatedTitle: "Related Excursions",
    verificationSampleNotice:
      "Sample itinerary awaiting final confirmation of schedules and tariffs by our local operator.",
    bookingPanel: {
      selectDepartureCity: "Departure city",
      selectDate: "Travel date",
      selectOption: "Choose experience tier",
      standardOption: "Standard Experience",
      vipOption: "VIP Option",
      participants: "Participants",
      adults: "Adults",
      children: "Children",
      infants: "Infants",
      childAges: "Child ages",
      childDiscountNote: "Children up to 12 yrs: 50% off",
      adultAgeHint: "Age 13+",
      childAgeHint: "Ages 0–12 · 50% off",
      optionalExtras: "Optional extras",
      totalLabel: "Estimated total",
      depositLabel: "Deposit due now",
      priceOnRequestNote:
        "This experience is quoted individually based on your date, party size, and departure city.",
      reserveNow: "Continue to Booking",
      requestVipQuote: "Request a VIP Experience",
      addToTripBuilder: "Add to Build Your Trip",
      checkAvailability: "Availability check",
      availableStatus: "Available",
      unavailableStatus: "Unavailable",
      nextAvailableDates: "Next available dates",
      selectNextDate: "Use date",
      pickupZonesTitle: "Hotel Pickup Areas",
      noPickupNeeded: "Direct marina or central meeting point.",
    },
  },
  terminology: {
    standardExperience: "Standard Experience",
    vipExperience: "VIP Experience",
    vipOption: "VIP Option",
    standardOption: "Standard Option",
    vipBooking: "VIP Booking",
    vipTransfer: "VIP Transfer",
    requestVip: "Request a VIP Experience",
    standardOrVip: "Standard or VIP",
    priceOnRequest: "Price on request",
    sharedGroup: "Shared Small Group",
    perPerson: "per person",
  },
  pricing: {
    from: "From",
    perPerson: "per person",
    onRequest: "Price on request",
    discount: "Discount",
    depositDueNow: "Deposit due now",
    remainingBalance: "Remaining balance",
    payLater: "Pay on pickup / later",
    fullPayment: "Pay in full",
    lowestAcrossCities: "Lowest across departure cities",
    fromCityPrefix: "From",
    noExcursionsSelected: "No excursions selected",
    illustrativeTripSubtotal: "Illustrative trip subtotal",
    partialEstimateLabel: "Partial estimate (excludes on-request experiences)",
    allOnRequestNote: "Selected experiences require an operator quote.",
    partialEstimateNote:
      "Subtotal covers priced excursions only; on-request experiences are quoted separately by the operator.",
    maxCapacityWarning: "Maximum capacity for this option is",
    minParticipantsWarning: "Minimum participants required:",
    childDiscountBadge: "Children up to 12 yrs: 50% off",
    childAgeRange: "Ages 0–12 (50% off)",
    adultAgeRange: "Age 13+",
    childRateRule:
      "Children up to 12 years receive 50% off the adult per-person price. From age 13, the adult price applies.",
  },
  availability: {
    available: "Available",
    unavailable: "Unavailable on selected date",
    invalidDate: "Invalid date format",
    pastDate: "Please select today or a future date",
    outOfSeason: "Not operating in this season",
    blackoutDate: "No scheduled departure on this date",
    dayNotOperated: "No scheduled departure on this date",
    minAdvanceNotMet: "Date is too close to departure",
    maxAdvanceExceeded: "Date is beyond the booking horizon",
    cityNotSupported: "Does not depart from this city",
    soldOut: "Sold out",
    onRequest: "On request",
    toBeConfirmed: "Availability to be confirmed",
    instantConfirmation: "Instant confirmation",
    operatorConfirmationRequired: "Operator confirmation",
    seasons: {
      all: "All seasons",
      spring: "Spring (Mar–May)",
      summer: "Summer (Jun–Aug)",
      "peak-summer": "Peak Summer (Jul–Aug)",
      autumn: "Autumn (Sep–Nov)",
      winter: "Winter (Dec–Feb)",
    },
    seasonShort: {
      all: "All seasons",
      spring: "Spring",
      summer: "Summer",
      "peak-summer": "Peak Summer",
      autumn: "Autumn",
      winter: "Winter",
    },
    seasonalBadges: {
      spring: "Spring Experiences",
      summer: "Summer Experiences",
      peakSummer: "Peak Summer (Jul–Aug)",
      autumn: "Autumn Experiences",
      winter: "Winter Experiences",
      offSeason: "Autumn, Winter & Spring Experiences",
      allYear: "Available All Year",
    },
    suitability: {
      ideal: "Best in this season",
      available: "Operating in this season",
      heatCaution: "Early start — midday heat in Jul–Aug",
      outOfSeason: "Not operating in this season",
    },
  },
  booking: {
    statuses: {
      confirmed: "Confirmed (Demo)",
      pendingConfirmation: "Pending Confirmation",
      onRequest: "On-Request Quote",
      cancelled: "Cancelled (Demo)",
      completed: "Completed",
    },
    paymentStatuses: {
      paid: "Simulated Full Payment",
      depositPaid: "Simulated Deposit",
      payOnArrival: "Pay on Arrival (Demo)",
      onRequestQuote: "Quote Request (Demo)",
      pending: "Pending (Demo)",
      refunded: "Simulated Refund",
      cancelled: "Cancelled (Demo)",
    },
    paymentModes: {
      full: "Full Payment (100%)",
      deposit: "Deposit Payment",
      payLater: "Pay Later / Request Confirmation",
    },
    manage: {
      title: "Manage Your Bookings",
      subtitle:
        "Look up a demo reservation by reference, inspect vouchers, reschedule dates, or test cancellation.",
      lookupTitle: "Find a Reservation",
      lookupSubtitle:
        "Enter a reference code such as ADM-2026-MON01 or browse the local demo bookings stored in your browser.",
      referenceLabel: "Booking reference",
      referencePlaceholder: "e.g. ADM-2026-MON01",
      emailOrLastNameLabel: "Email or last name (optional)",
      emailOrLastNamePlaceholder: "e.g. kowalski@example.test",
      lookupBtn: "Look Up Booking",
      showAllDemoBtn: "Show All Bookings",
      resetDemoBtn: "Reset Demo Bookings",
      notFoundMsg: "No booking matched that reference in this browser.",
      bookingsListTitle: "Saved Browser Reservations",
      rescheduleTitle: "Reschedule Date",
      rescheduleDateLabel: "New travel date",
      confirmRescheduleBtn: "Update Date",
      cancelBookingBtn: "Cancel Reservation",
      confirmCancelBtn: "Confirm Demo Cancellation",
      viewVoucherBtn: "Open Voucher",
      demoSeedBadge: "Demo Sample",
    },
    voucher: {
      notFoundTitle: "Booking not found",
      notFoundDesc:
        "We could not locate a demo reservation with that reference in this browser session. You can look up pre-seeded demo bookings or manage your reservations below.",
      manageLookupBtn: "Manage & Lookup Bookings",
      browseToursBtn: "Browse Excursions",
      bannerOnRequest: "Demo Quote Request Recorded",
      bannerPending: "Demo Reservation Pending Confirmation",
      bannerCancelled: "Demo Reservation Cancelled",
      bannerConfirmed: "Demo Reservation Confirmed",
      descOnRequest:
        "Demo quote request saved in this browser — no payment was charged and no request or email was sent to the operator.",
      descCancelled:
        "Demo cancellation saved in this browser — no operator booking or email was affected.",
      descConfirmed:
        "Demo reservation saved in this browser — no payment was charged and no booking or email was sent to the operator.",
      demoBannerTitle: "Demo Voucher · Saved in This Browser Only",
      demoBannerSubtitle: "No payment charged · Not sent to operator",
      referenceLabel: "Reference",
      voucherRefLabel: "Demo Voucher Reference",
      previewNotice:
        "Preview mode — operator contact details pending confirmation",
      viewItinerary: "View full excursion itinerary",
      schedulePickupTitle: "Schedule & Pickup Details",
      travelDate: "Travel Date",
      departureReturn: "Departure / Return",
      departureCity: "Departure City",
      pickupZone: "Pickup Zone",
      hotelAddress: "Hotel / Address",
      leadTravellerTitle: "Lead Traveller & Party",
      leadGuest: "Lead Guest",
      email: "Email",
      phone: "Phone",
      nationality: "Nationality",
      participants: "Participants",
      specialRequests: "Special Requests",
      paymentBreakdownTitle: "Payment & Extras Breakdown",
      excursionBase: "Excursion Base",
      optionalExtrasNone: "No optional extras selected",
      totalValue: "Total Reservation Value",
      discountLabel: "Discount",
      paymentMode: "Payment Mode",
      simulatedAmount: "Simulated Amount (Not Charged)",
      remainingBalance: "Remaining Balance",
      demoTxnId: "Demo Transaction ID",
      issuedOn: "Issued",
      cancellationPolicyLabel: "Illustrative cancellation policy:",
      printBtn: "Print Voucher",
      downloadBtn: "Download Demo Voucher",
      needChangesText:
        "Need to review, reschedule, or cancel this demo reservation?",
      manageBtn: "Manage Booking",
      exploreMoreBtn: "Explore More Excursions",
      htmlTitlePrefix: "Demo Voucher",
      htmlWatermark:
        "DEMO VOUCHER · SAVED IN THIS BROWSER ONLY — NO PAYMENT CHARGED & NO BOOKING SENT TO THE OPERATOR",
      htmlSubbrandExcursions: "Excursions",
      htmlOperatorContact: "Operator Contact",
    },
  },
  checkout: {
    stepper: {
      step1: "Experience",
      step2: "Details",
      step3: "Pickup",
      step4: "Payment",
      step5: "Voucher",
      step6: "Payment",
      step7: "Voucher",
      steps7: {
        step1: "01 Review",
        step2: "02 Contact",
        step3: "03 Travellers",
        step4: "04 Pickup",
        step5: "05 Summary & Terms",
        step6: "06 Payment",
        step7: "07 Voucher",
      },
    },
    promo: {
      label: "Promo code",
      placeholder: "e.g. DAYMORE10 or HOTEL5",
      applyBtn: "Apply",
      removeBtn: "Remove",
      discountLabel: "Discount",
      appliedNote: "Promo code applied",
      hint: "Try DAYMORE10 (10% off €30+) or HOTEL5 (5% off half-day outings).",
      invalidEmpty: "Enter a promo code.",
      invalidUnknown: "Promo code not recognized or expired.",
      invalidOnRequest:
        "Promo codes cannot be applied to on-request quoted excursions.",
      invalidMinTotal:
        "DAYMORE10 applies to excursions with a subtotal of at least €30.",
      invalidHotel5:
        "HOTEL5 is valid only on short or half-day hotel excursions (up to 6 hours).",
    },
    title: "Complete Your Preview Booking",
    subtitle:
      "Review your excursion details, enter lead traveller contact and hotel pickup information, and choose a simulated payment option.",
    noDraftTitle: "No active excursion selected",
    noDraftBody:
      "Select an excursion, departure city, and travel date first to begin the preview checkout.",
    browseToursBtn: "Browse Excursions",
    contactSectionTitle: "Lead Traveller Details",
    firstName: "First name",
    lastName: "Last name",
    email: "Email address",
    phone: "Phone / WhatsApp",
    whatsapp: "WhatsApp (optional)",
    nationality: "Nationality (optional)",
    pickupSectionTitle: "Hotel & Pickup Logistics",
    pickupZoneLabel: "Pickup zone",
    hotelLabel: "Hotel name or address",
    hotelPlaceholder: "e.g. Iberostar Selection Kuriat Palace, Skanes",
    specialRequestsLabel: "Special requests (optional)",
    specialRequestsPlaceholder:
      "Dietary notes, child seat request, or preferred pickup notes",
    travellersSectionTitle: "Party Summary",
    adultLabel: "Adults",
    childLabel: "Children",
    infantLabel: "Infants",
    childDiscountNote: "Children up to 12 yrs: 50% off",
    adultAgeHint: "Age 13+",
    childAgeHint: "Ages 0–12 (50% off)",
    paymentSectionTitle: "Payment Option (Preview Simulation)",
    payFullTitle: "Pay in full now (Simulated)",
    payFullDesc: "100% simulated card confirmation — no real charge is made.",
    payDepositTitle: "Reserve with deposit (Simulated)",
    payDepositDesc:
      "Pay the illustrative deposit in demo mode and settle the balance later.",
    payLaterTitle: "Pay on pickup / Request confirmation",
    payLaterDesc:
      "Reserve without card input and confirm pickup directly with the operator.",
    onRequestSubmitDesc:
      "This VIP / on-request experience is quoted individually — submit your request without payment.",
    summaryTitle: "Excursion Summary",
    continueToPayment: "Continue to Payment Step",
    submitQuoteRequest: "Submit Quote Request (Demo)",
    validation: {
      firstNameRequired: "Please enter your first name.",
      lastNameRequired: "Please enter your last name.",
      emailRequired: "Please enter your email address.",
      emailInvalid: "Please enter a valid email address.",
      phoneRequired: "Please enter a phone or WhatsApp number (min. 6 characters).",
      hotelRequired: "Please enter your hotel name or pickup address.",
      dateRequired: "Please select a valid travel date.",
      fixErrors: "Please check the highlighted fields before continuing.",
    },
    paymentPage: {
      title: "Simulated Payment Step",
      subtitle:
        "This step demonstrates checkout confirmation without processing any real card transaction.",
      demoNotice:
        "Preview Notice: Do not enter real payment credentials. Clicking confirm records a local browser booking only.",
      simulateSuccessBtn: "Simulate Successful Confirmation",
      simulateFailureBtn: "Simulate Declined Test",
      backToCheckoutBtn: "Back to Checkout Details",
      cardHolderLabel: "Cardholder name (demo)",
      cardNumberLabel: "Test card number",
      expiryLabel: "Expiry",
      cvcLabel: "CVC",
      cardHint: "Illustrative demo fields only — nothing is transmitted.",
      processing: "Generating demo voucher...",
      failedNotice:
        "Simulated payment decline triggered for testing. You can retry confirmation or go back to choose Pay Later.",
      retryBtn: "Retry Confirmation",
    },
  },
  destinations: {
    indexTitle: "Tunisia Departure Cities",
    indexSubtitle:
      "Six coastal and capital departure bases — led by Monastir — with transparent hotel pickup zones and realistic schedules.",
    primaryHubBadge: "Primary Departure City",
    excursionsCount: "departures available",
    exploreHubCta: "View Departures",
    pickupZonesTitle: "Hotel & Marina Pickup Zones",
    nearbyAttractionsTitle: "Nearby Landmarks",
    faqTitle: "Local Departure FAQs",
    departuresFromTitle: "Excursions Departing From",
    setActiveHubBtn: "Set as My Departure City",
    activeHubConfirmed: "Active Departure City",
    mapTitle: "Pickup Zones & Regional Map",
    airportTransferTitle: "Airport & Intercity Transfers",
  },
  collections: {
    indexTitle: "Curated Tunisia Collections",
    indexSubtitle:
      "Seasonal guides, short hotel-friendly escapes, VIP options, and structured multi-day holiday blueprints.",
    filterAll: "All Collections",
    filterEditorial: "Editorial Guides",
    filterPackage: "Multi-Day Packages",
    excursionsInCollection: "excursions in this collection",
    idealForLabel: "Ideal for",
    recommendedHubLabel: "Recommended base",
    viewCollectionCta: "Open Collection",
    backToCollections: "All Collections",
    plannerTitle: "Plan This Collection",
    plannerSubtitle:
      "Load these curated excursions directly into Build Your Trip or browse them individually.",
    addAllToTripBtn: "Add Collection to Build Your Trip",
    addedToTripNotice: "Added to your trip planner",
  },
  experiences: {
    indexTitle: "Experiences by Theme",
    indexSubtitle:
      "Browse Tunisia's five core excursion categories — from UNESCO Roman heritage and 2-day Sahara crossings to coastal sails and family outings.",
    pacingLabel: "Typical pacing",
    idealForLabel: "Best suited for",
    seasonalLabel: "Seasonal guidance",
    featuredCollectionLabel: "Featured collection",
    viewToursCta: "View Category Excursions",
    backToExperiences: "All Experience Categories",
  },
  sahara: {
    eyebrow: "2 Days / 1 Night Desert Crossings",
    heroTitle: "The Tunisian Sahara — Sized for Coastal Stays",
    heroSubtitle:
      "Every desert route stays within 2 days / 1 night from Monastir, Sousse, Mahdia, Hammamet, Tunis, or Port El Kantaoui — combining Matmata, Douz, Ksar Ghilane, and Chott El Jerid.",
    heroCta: "Compare 2-Day Sahara Tours",
    compareTitle: "Four Signature Desert Landscapes",
    compareSubtitle:
      "Understand how Matmata, Douz, Ksar Ghilane, and Chott El Jerid fit together across our overnight routes.",
    terrainLabel: "Terrain",
    highlightLabel: "Highlight",
    bestForLabel: "Best for",
    routesLabel: "Included on",
    departureCoverageTitle: "Departures by Coastal City",
    departureCoverageSubtitle:
      "Check which 2-day Sahara expeditions pick up directly from your resort town.",
    toursTitle: "2-Day Sahara Expeditions",
    toursSubtitle:
      "Choose between Standard small-group crossings and VIP 4x4 options.",
    routeMapTitle: "Southern Tunisia Sahara Corridor",
  },
  vip: {
    eyebrow: "Tailored Tunisia Travel",
    heroTitle: "Your journey. Your way.",
    heroSubtitle:
      "A more personal way to explore, with arrangements shaped around your party. VIP is priced per person or quoted on request.",
    heroCtaBrowse: "Browse VIP Options",
    heroCtaEnquire: "Request a VIP Experience",
    comparisonTitle: "Standard Experience vs VIP Experience",
    comparisonSubtitle:
      "We keep both tiers transparent: choose the small-group value of a Standard Experience or upgrade to a dedicated VIP Option.",
    featureColumnTitle: "Travel Aspect",
    standardColumnTitle: "Standard Experience",
    vipColumnTitle: "VIP Experience",
    comparisonRows: [
      {
        feature: "Vehicle / Vessel",
        standard: "Shared air-conditioned coach, minibus, or passenger yacht",
        vip: "Arrangements tailored to your party and confirmed by the operator",
      },
      {
        feature: "Pricing Structure",
        standard: "Per adult, with 50% off for children up to 12 years",
        vip: "Priced per person (50% off for children up to 12 years), or Price on request for tailor-made routes",
      },
      {
        feature: "Pickup & Pacing",
        standard: "Scheduled hotel route with fixed monument timings",
        vip: "Direct lobby pickup at your preferred time with flexible photo and café stops",
      },
      {
        feature: "Guide & Languages",
        standard: "Licensed multilingual group guide (EN / FR / DE / PL depending on departure)",
        vip: "Dedicated driver-guide or optional specialist historian on request",
      },
    ],
    fleetTitle: "What Makes an adaymore VIP Experience",
    fleetSubtitle:
      "Honest about what is confirmed: the operator agrees the details of your VIP day with you.",
    fleetPoints: [
      {
        title: "Dedicated Vehicles & Boat Charters",
        body: "Tell us who is travelling and what matters to you. The operator confirms how your day can be arranged.",
      },
      {
        title: "Custom Departure Times",
        body: "Start earlier to beat midday heat at El Jem or linger longer at Sidi Bou Saïd cafés without waiting on a coach schedule.",
      },
      {
        title: "Transparent On-Request Quotes",
        body: "Custom Sahara camps, multi-stop routes, and VIP transfers are quoted clearly as Price on request by the local team.",
      },
    ],
    transferTitle: "VIP Transfers & Airport Pickups",
    transferSubtitle:
      "Need a direct Monastir, Enfidha, or Tunis airport transfer or intercity car? Submit a request below.",
    toursTitle: "Excursions Offering VIP Options",
    toursSubtitle:
      "Every excursion below can be booked directly as a VIP Option or requested via custom quote.",
    enquiryTitle: "Request a VIP Experience or Transfer",
    enquirySubtitle:
      "Tell us your departure city, preferred dates, and group size — saved locally in preview mode.",
  },
  tripBuilder: {
    title: "Build Your Tunisia Trip",
    subtitle:
      "Combine half-day escapes, full-day heritage tours, and 2-day Sahara crossings — with automatic schedule conflict checks — or request a custom VIP quote or transfer.",
    tabs: {
      itinerary: "Multi-Day Planner",
      quote: "Custom & VIP Quote",
      transfer: "VIP Transfer",
    },
    addTourLabel: "Select excursion",
    dateLabel: "Date",
    departureCityLabel: "Departure city",
    variantLabel: "Option (Standard / VIP)",
    travellersLabel: "Travellers",
    addItemBtn: "Add to Trip Plan",
    itineraryTitle: "Your Planned Excursions",
    emptyItineraryTitle: "Your trip plan is empty",
    emptyItineraryBody:
      "Add excursions on the left to check day-by-day timing, avoid 2-day Sahara overlaps, and see an illustrative EUR estimate.",
    conflictsTitle: "Schedule & Availability Checks",
    conflictSuggestionsLabel: "Quick fixes",
    applySuggestionBtn: "Apply",
    removeBtn: "Remove",
    tripSummaryTitle: "Trip Cost Summary",
    requestCustomQuoteBtn: "Send Plan as Custom Quote",
    customQuoteForm: {
      preferredStartDate: "Preferred start date",
      durationDays: "Trip duration (days)",
      styleLabel: "Preferred style",
      styleOptions: {
        vipCustom: "VIP, changed to suit us",
        vipStandard: "VIP, the usual route",
        smallGroup: "Standard Small-Group Mix",
        family: "Family-Friendly Pacing",
      },
      budgetLabel: "Comfort level",
      budgetOptions: {
        essential: "Essential",
        comfort: "Comfort",
        signature: "Signature",
        bespoke: "Tailored VIP",
      },
      interestsLabel: "Interests",
      notesLabel: "Additional notes or hotel name",
      submitBtn: "Save Quote Request (Demo)",
      successTitle: "Custom Quote Saved (Demo)",
      successBody:
        "Your trip request is saved locally in this browser. No message was sent to the operator.",
      referenceLabel: "Quote Reference",
    },
    transferForm: {
      directionLabel: "Transfer type",
      directions: {
        airportToHotel: "Airport to Hotel",
        hotelToAirport: "Hotel to Airport",
        vipTransfer: "VIP Point-to-Point Transfer",
      },
      airportLabel: "Airport or pickup point",
      airportPlaceholder: "e.g. Monastir Habib Bourguiba Airport (MIR)",
      destinationLabel: "Destination city or hotel",
      destinationPlaceholder: "e.g. Iberostar Selection Kuriat Palace, Skanes",
      dateLabel: "Date",
      timeLabel: "Flight or pickup time",
      adultsLabel: "Adults",
      childrenLabel: "Children",
      luggageLabel: "Suitcases",
      flightLabel: "Flight number (optional)",
      customerNameLabel: "Full name",
      emailLabel: "Email address",
      phoneLabel: "Phone / WhatsApp",
      notesLabel: "Notes (child seats, extra stops, etc.)",
      submitBtn: "Request VIP Transfer (Demo)",
      successTitle: "VIP Transfer Request Saved (Demo)",
      successBody:
        "Your transfer inquiry is saved locally in this browser. No booking or email was sent.",
      referenceLabel: "Transfer Reference",
    },
  },
  saved: {
    title: "Saved Wishlist",
    subtitle:
      "Excursions and curated collections bookmarked in your browser for quick comparison.",
    savedToursTitle: "Saved Excursions",
    savedCollectionsTitle: "Saved Collections",
    emptyTitle: "No saved excursions yet",
    emptyBody:
      "Tap the heart icon on any excursion or collection to keep it here while planning your Tunisia stay.",
    browseToursBtn: "Browse Excursions",
    clearAllBtn: "Clear Saved",
    removeBtn: "Remove",
  },
  contact: {
    title: "Contact & Operator Inquiries",
    subtitle:
      "Send a general question, request a VIP Experience quote, or arrange an airport transfer across our six Tunisian departure cities.",
    tabs: {
      general: "General Inquiry",
      vip: "VIP Experience Quote",
      transfer: "VIP Transfer",
    },
    operatorNoticeTitle: "Local Operator Channel Status",
    form: {
      nameLabel: "Full name",
      emailLabel: "Email address",
      phoneLabel: "Phone / WhatsApp (optional)",
      departureCityLabel: "Departure city / Hotel area",
      subjectLabel: "Topic",
      messageLabel: "Your message",
      submitBtn: "Send Inquiry (Demo)",
      successTitle: "Inquiry Recorded in Preview Mode",
      successBody:
        "Thank you — your preview inquiry has been recorded locally in this browser session.",
    },
    directChannelsTitle: "Direct Operator Channels",
  },
  about: {
    eyebrow: "About adaymore",
    title: "Grounded in the Tunisian Sahel. Built for Clear Discovery.",
    subtitle:
      "adaymore brings together short excursions, cultural days, coastal trips, family outings and two-day Sahara adventures from Monastir and five more departure cities.",
    principlesTitle: "How Our Catalogue Is Structured",
    storyEyebrow: "Why Monastir First",
    storyTitle: "From the Ribat Quayside to the Grand Erg Dunes",
    hubsTitle: "Six Departure Cities Across Tunisia",
    hubsSubtitle:
      "Each departure city reflects realistic driving distances, pickup corridors, and seasonal schedules.",
    ctaPrimary: "Explore Excursions",
    ctaSecondary: "Explore VIP Experiences",
  },
  faq: {
    eyebrow: "Help & Practical Guidance",
    title: "Frequently Asked Questions",
    subtitle:
      "Transparent answers on EUR pricing, Standard vs VIP options, seasonal availability, hotel pickups, and 2-day Sahara logistics.",
    searchPlaceholder: "Search questions (e.g. Sahara, Kuriat, VIP, pickup)...",
    allCategories: "All topics",
    noMatches: "No questions matched your search.",
  },
  terms: {
    eyebrow: "Policy & Preview Notice",
    title: "Terms & Cancellation Information",
    subtitle:
      "Illustrative booking guidelines, cancellation reference windows, and preview disclosures for adaymore.",
    demoNoticeTitle: "Preview Platform Notice",
    tiersTitle: "1. Illustrative Cancellation Windows",
    colType: "Excursion Type",
    colWindow: "Reference Notice Window",
    colNote: "Confirmation Note",
  },
  common: {
    loading: "Loading...",
    errorTitle: "Something went wrong",
    retry: "Try again",
    backHome: "Back to Home",
    close: "Close",
    cancel: "Cancel",
    confirm: "Confirm",
    save: "Save",
    saved: "Saved",
    remove: "Remove",
    edit: "Edit",
    yes: "Yes",
    no: "No",
    adults: "Adults",
    children: "Children",
    infants: "Infants",
    departureHub: "Departure city",
    bookNow: "Reserve excursion",
    requestQuote: "Request VIP quote",
    learnMore: "Learn more",
    viewAll: "View all",
    quickStop: "Quick stop",
  },
};
