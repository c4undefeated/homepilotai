const STRIPE_PAYMENT_LINK = "https://buy.stripe.com/28E7sLd6j2CZ1OK5CH2cg00";

export const useStripeCheckout = () => {
  const openCheckout = () => {
    window.open(STRIPE_PAYMENT_LINK, "_blank");
  };

  return { openCheckout };
};
