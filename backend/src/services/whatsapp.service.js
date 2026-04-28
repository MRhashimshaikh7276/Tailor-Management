const db = require('../models');
const logger = require('../utils/logger');

/**
 * Get WhatsApp settings from GeneralSettings
 */
const getWhatsAppSettings = async () => {
  try {
    const settings = await db.GeneralSettings.findOne();
    console.log('GeneralSettings found:', settings ? settings.dataValues : 'null');
    return {
      enabled: settings?.whatsapp_message || false,
      url: settings?.whatsapp_url || '',
      apiKey: settings?.whatsapp_api_key || '',
    };
  } catch (err) {
    console.error('Error fetching GeneralSettings:', err);
    return { enabled: false, url: '', apiKey: '' };
  }
};

/**
 * Format phone number for WhatsApp (remove any non-digits and add country code if needed)
 */
const formatPhoneNumber = (phone) => {
  // Remove all non-digit characters
  let cleaned = phone.replace(/\D/g, '');

  // If doesn't start with country code, assume India (+91)
  if (!cleaned.startsWith('91') && cleaned.length === 10) {
    cleaned = '91' + cleaned;
  }

  return cleaned;
};

/**
 * Send WhatsApp message to customer about new order
 */
exports.sendOrderConfirmation = async (order) => {
  try {
    console.log('=== WhatsApp Service Debug ===');
    console.log('Order ID:', order?.id);
    console.log('Order customer:', order?.customer);

    const { enabled, url, apiKey } = await getWhatsAppSettings();

    console.log('WhatsApp settings - enabled:', enabled);
    console.log('WhatsApp settings - url:', url);
    console.log('WhatsApp settings - apiKey:', apiKey ? '**' : 'empty');

    // Check if WhatsApp messaging is enabled
    if (!enabled) {
      logger.info('WhatsApp messaging is disabled in settings');
      return { success: false, message: 'WhatsApp messaging is disabled' };
    }

    // Check if URL and API key are configured
    if (!url || !apiKey) {
      logger.warn('WhatsApp URL or API key not configured');
      return { success: false, message: 'WhatsApp not configured' };
    }

    // Get customer info
    const customer = order.customer;
    console.log('Customer object:', customer);

    if (!customer) {
      console.log('Customer not found - fetching from order');
      // Try to fetch customer directly
      if (order.customerId) {
        const Customer = db.Customer;
        const fetchedCustomer = await Customer.findByPk(order.customerId);
        console.log('Fetched customer:', fetchedCustomer);
        if (fetchedCustomer) {
          // Create customer-like object
          customer = { name: fetchedCustomer.name, phone: fetchedCustomer.phone };
        }
      }
    }

    if (!customer) {
      logger.warn('Customer not found for order:', order.id);
      return { success: false, message: 'Customer not found' };
    }

    const phone = customer.phone;
    if (!phone) {
      logger.warn('Customer phone not found:', customer.id);
      return { success: false, message: 'Customer phone not found' };
    }

    // Format phone number
    const formattedPhone = formatPhoneNumber(phone);

    // Build message
    const balance = Number(order.totalSellingPrice) - Number(order.advancePayment || 0);
    let messageText = `Dear ${customer.name}, Your order has been confirmed! Order Number: ${order.orderNumber}, Total Amount: ₹${order.totalSellingPrice}, Status: ${order.status}.`;

    if (order.advancePayment > 0) {
      messageText += ` Advance Paid: ₹${order.advancePayment}, Balance: ₹${balance}.`;
    }
    messageText += ` Thank you for choosing us! - RCITMS Team`;

    // Try different payload formats based on common WhatsApp API providers
    // This provider seems to use a simpler format
    const payload = {
      mobile: formattedPhone,
      message: messageText
    };

    // Alternative format for some providers:
    // const payload = {
    //   phone: formattedPhone,
    //   text: messageText
    // };

    // Or WhatsApp Business API format:
    // const payload = {
    //   messaging_product: 'whatsapp',
    //   to: formattedPhone,
    //   type: 'text',
    //   text: { body: messageText }
    // };

    console.log('=== WhatsApp API Call ===');
    console.log('Phone:', formattedPhone);
    console.log('URL:', url);
    console.log('Message:', messageText);
    console.log('Payload:', JSON.stringify(payload));

    let responseData;
    let responseOk = false;

    try {
      // The API server returns 405 for POST - it only accepts GET
      // Try with GET request and query parameters
      console.log('Trying GET request with query parameters...');
      const params = new URLSearchParams({
        apikey: apiKey,
        mobile: formattedPhone,
        msg: messageText,

      });

      const fullUrl = `${url}?${params.toString()}`;
      console.log('Full GET URL:', fullUrl);

      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);

      const responseText = await response.text();
      console.log('Response text:', responseText);

      // Try to parse as JSON, if not assume it's an error
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        responseData = { error: responseText };
      }

      responseOk = response.ok;
    } catch (fetchError) {
      console.error('WhatsApp fetch error:', fetchError);
      return { success: false, message: fetchError.message };
    }

    if (responseOk || responseData?.success) {
      console.log(`WhatsApp message sent successfully to ${phone}`);
      return { success: true, message: 'WhatsApp message sent' };
    } else {
      console.error('WhatsApp API error:', responseData);
      return { success: false, message: responseData?.message || responseData?.error || 'Failed to send WhatsApp message' };
    }

  } catch (error) {
    logger.error('Error sending WhatsApp message:', error);
    // Don't throw - just log the error so order creation doesn't fail
    return { success: false, message: error.message };
  }
};

/**
 * Check if WhatsApp is enabled
 */
exports.isWhatsAppEnabled = async () => {
  const settings = await getWhatsAppSettings();
  return settings.enabled && settings.url && settings.apiKey;
};
