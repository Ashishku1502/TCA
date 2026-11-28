export interface RetentionStep {
  id: string;
  type: string;
  title: string;
  delay: string;
  subject: string;
  description: string;
}

export interface RetentionSequence {
  id: string;
  name: string;
  description: string;
  steps: RetentionStep[];
}

export const RETENTION_SEQUENCES: RetentionSequence[] = [
  {
    id: 'welcome',
    name: 'Welcome Series',
    description: 'Nurture new subscribers and introduce the TCA garment philosophy.',
    steps: [
      {
        id: 'welcome_1',
        type: 'welcome_1',
        title: 'Welcome Email',
        delay: 'Immediate',
        subject: 'Welcome to the Archive / TCA Blanks',
        description: 'Sent immediately when a user signs up. Outlines the seasonal blank drop schedule and wholesale limits.'
      },
      {
        id: 'welcome_2',
        type: 'welcome_2',
        title: 'Brand Introduction',
        delay: '1 Day Delay',
        subject: 'The TCA Standard: Garment Architecture',
        description: 'Introduces French Terry knit weights, garment-dye standards, and pre-shrink tolerances (under 1.5%).'
      },
      {
        id: 'welcome_3',
        type: 'welcome_3',
        title: 'Offer Email',
        delay: '3 Days Delay',
        subject: '10% off your initial sample kit (TCA)',
        description: 'Sends a dynamic single-use 10% discount code to encourage first-time sample purchases.'
      }
    ]
  },
  {
    id: 'abandoned',
    name: 'Abandoned Cart',
    description: 'Recover high-value checkout sessions with tiered discount incentives.',
    steps: [
      {
        id: 'abandoned_1h',
        type: 'abandoned_1h',
        title: '1-Hour Reminder',
        delay: '1 Hour Delay',
        subject: 'Your sample blanks are still reserved (TCA)',
        description: 'Mild check-in indicating temporary warehouse inventory reservation.'
      },
      {
        id: 'abandoned_24h',
        type: 'abandoned_24h',
        title: '24-Hour Reminder',
        delay: '24 Hours Delay',
        subject: '15% off your reserved garments (TCA)',
        description: 'Urgency incentive providing a single-use 15% discount code valid for 48 hours.'
      },
      {
        id: 'abandoned_48h',
        type: 'abandoned_48h',
        title: '48-Hour Reminder',
        delay: '48 Hours Delay',
        subject: 'Final Notice: Free Cargo Shipping (TCA)',
        description: 'Final notice waiving shipping costs using code TCA-FREESHIP before cart release.'
      }
    ]
  },
  {
    id: 'post_purchase',
    name: 'Post Purchase',
    description: 'Nurture clients after ordering, share care tips, and gather reviews.',
    steps: [
      {
        id: 'post_purchase_thanks',
        type: 'post_purchase_thanks',
        title: 'Thank You Email',
        delay: 'Immediate',
        subject: 'Order secure confirmation (TCA)',
        description: 'Immediate purchase confirmation, listing order ID and manual payment wire guidelines.'
      },
      {
        id: 'post_purchase_edu',
        type: 'post_purchase_edu',
        title: 'Product Education',
        delay: '3 Days Delay',
        subject: 'Technical care guide: preserving your blanks',
        description: 'Technical guide outlining proper wash temperatures (under 30°C) and drying methods.'
      },
      {
        id: 'post_purchase_review',
        type: 'post_purchase_review',
        title: 'Review Request',
        delay: '7 Days Delay',
        subject: 'Share your observations: leave a review',
        description: 'Requests detailed client feedback on drape quality, color accuracy, and fit metrics.'
      }
    ]
  },
  {
    id: 'winback',
    name: 'Win Back',
    description: 'Re-engage inactive brands who have not purchased in 30 or 60 days.',
    steps: [
      {
        id: 'winback_30d',
        type: 'winback_30d',
        title: '30-Day Sequence',
        delay: '30 Days Inactive',
        subject: 'New dye lab runs are open for reservation (TCA)',
        description: 'Showcases fresh seasonal dye runs and catalog drops to invite re-engagement.'
      },
      {
        id: 'winback_60d',
        type: 'winback_60d',
        title: '60-Day Sequence',
        delay: '60 Days Inactive',
        subject: '20% off your next production capsule (TCA)',
        description: 'Strongest win-back offer providing a single-use 20% discount code.'
      }
    ]
  }
];

export function getEmailTemplateHtml(type: string, name: string, data: any = {}): string {
  const defaultCode = `WELCOME-${name.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 8) || "MEMBER"}-8912`;
  const defaultCheckoutUrl = window.location.origin;
  const defaultOrderId = data.orderId || "TCA-B2B-8972";
  const defaultCartTotal = data.cartTotal || "450";

  switch (type) {
    case 'welcome_1':
      return `
        <div style="background-color: #fafafa; padding: 48px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 2px solid #000000; overflow: hidden; box-shadow: 6px 6px 0px #000000;">
            <div style="padding: 32px 32px 20px 32px; border-bottom: 2px solid #000000; background-color: #000000; color: #ffffff;">
              <div style="font-size: 14px; font-weight: 900; letter-spacing: 4px; font-family: monospace;">THE COLLABORATIVE ARCHIVE</div>
              <div style="font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #a3a3a3; margin-top: 4px; font-family: monospace;">// WELCOME SERIES / 01</div>
            </div>
            <div style="padding: 32px; color: #000000; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; font-family: monospace;">Hi ${name},</p>
              <p>Welcome to The Collaborative Archive. Your registered email is now locked into our seasonal blank drop schedules.</p>
              <p>TCA operates as an advanced manufacturing foundation for high-end streetwear labels. We design heavyweight French Terry, custom combed cotton blanks, and garment-dye programs that command premium retail values. Under this profile, you can order retail sample checkouts immediately or establish volume runs (50+ MOQ).</p>
              <div style="margin: 24px 0; padding: 16px; background-color: #f4f4f5; border: 1px solid #000000; font-family: monospace; font-size: 12px; text-align: center;">
                <strong>STATUS:</strong> ACTIVE ARCHIVE REGISTERED
              </div>
              <div style="text-align: center; margin: 28px 0 8px 0;">
                <a href="${defaultCheckoutUrl}" style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 12px 28px; font-weight: 900; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; border: 2px solid #000000; font-family: monospace;">
                  EXPLORE BLANKS CATALOG
                </a>
              </div>
              <div style="margin-top: 32px; border-top: 1px solid #e4e4e7; padding-top: 24px; font-size: 13px; color: #71717a; white-space: pre-line; font-family: monospace;">Cheers,\nRohit\nTCA Operations Desk</div>
            </div>
          </div>
        </div>
      `;

    case 'welcome_2':
      return `
        <div style="background-color: #fafafa; padding: 48px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 2px solid #000000; overflow: hidden; box-shadow: 6px 6px 0px #000000;">
            <div style="padding: 32px 32px 20px 32px; border-bottom: 2px solid #000000; background-color: #000000; color: #ffffff;">
              <div style="font-size: 14px; font-weight: 900; letter-spacing: 4px; font-family: monospace;">THE COLLABORATIVE ARCHIVE</div>
              <div style="font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #a3a3a3; margin-top: 4px; font-family: monospace;">// WELCOME SERIES / 02</div>
            </div>
            <div style="padding: 32px; color: #000000; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; font-family: monospace;">Hi ${name},</p>
              <p>Let's discuss garment construction. A high-end brand is built on structure, weight, and wash durability.</p>
              <p>All TCA blanks undergo pre-shrink industrial washes to guarantee under 1.5% shrinkage bounds. We knit our core custom fleece at 420GSM and our heavyweight tees at 280GSM to ensure they hold the structural streetwear drape after customization. Every batch is certified OEKO-TEX Standard 100 organic cotton, ready for custom screenprinting and dyeing runs.</p>
              
              <table style="width: 100%; border-collapse: collapse; margin: 24px 0; font-family: monospace; font-size: 11px; border: 1px solid #e4e4e7;">
                <tr style="background-color: #000000; color: #ffffff; font-weight: bold; text-transform: uppercase;">
                  <th style="padding: 8px; text-align: left;">PARAMETER</th>
                  <th style="padding: 8px; text-align: right;">SPECIFICATION</th>
                </tr>
                <tr>
                  <td style="padding: 8px; border-bottom: 1px solid #e4e4e7;">Composition</td>
                  <td style="padding: 8px; text-align: right; border-bottom: 1px solid #e4e4e7; font-weight: bold;">100% Organic Cotton</td>
                </tr>
                <tr>
                  <td style="padding: 8px; border-bottom: 1px solid #e4e4e7;">Fleece Weight</td>
                  <td style="padding: 8px; text-align: right; border-bottom: 1px solid #e4e4e7; font-weight: bold;">420GSM Heavy French Terry</td>
                </tr>
                <tr>
                  <td style="padding: 8px;">Wash Shrinkage</td>
                  <td style="padding: 8px; text-align: right; font-weight: bold; color: #16a34a;">Under 1.5% Certified</td>
                </tr>
              </table>

              <div style="margin-top: 32px; border-top: 1px solid #e4e4e7; padding-top: 24px; font-size: 13px; color: #71717a; white-space: pre-line; font-family: monospace;">Regards,\nRohit\nTCA Manufacturing Desk</div>
            </div>
          </div>
        </div>
      `;

    case 'welcome_3':
      return `
        <div style="background-color: #fafafa; padding: 48px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 2px solid #000000; overflow: hidden; box-shadow: 6px 6px 0px #000000;">
            <div style="padding: 32px 32px 20px 32px; border-bottom: 2px solid #000000; background-color: #000000; color: #ffffff;">
              <div style="font-size: 14px; font-weight: 900; letter-spacing: 4px; font-family: monospace;">THE COLLABORATIVE ARCHIVE</div>
              <div style="font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #a3a3a3; margin-top: 4px; font-family: monospace;">// WELCOME SERIES / 03</div>
            </div>
            <div style="padding: 32px; color: #000000; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; font-family: monospace;">Hi ${name},</p>
              <p>Let's launch your first sample kit. Here's a custom 10% off voucher.</p>
              <p>Order standard blanks to verify weight, feel, and silhouette. Simply copy the code below and apply it inside your checkout drawer. Valid for 30 days.</p>
              
              <div style="margin: 24px 0; padding: 20px; background-color: #fffbeb; border: 2px dashed #f59e0b; text-align: center; font-family: monospace;">
                <span style="font-size: 9px; color: #b45309; letter-spacing: 2px; display: block; font-weight: bold; text-transform: uppercase; margin-bottom: 6px;">EXCLUSIVE VOUCHER</span>
                <strong>CODE:</strong> <span style="font-size: 18px; font-weight: bold; color: #b45309; letter-spacing: 0.5px;">${data.code || defaultCode}</span>
                <span style="display: block; font-size: 9px; color: #71717a; margin-top: 6px; text-transform: uppercase;">10% OFF TOTAL CART VALUE • VALID FOR 30 DAYS</span>
              </div>

              <div style="text-align: center; margin: 28px 0;">
                <a href="${defaultCheckoutUrl}" style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 12px 28px; font-weight: 900; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; border: 2px solid #000000; font-family: monospace;">
                  APPLY OFFER NOW
                </a>
              </div>

              <div style="margin-top: 32px; border-top: 1px solid #e4e4e7; padding-top: 24px; font-size: 13px; color: #71717a; white-space: pre-line; font-family: monospace;">Best,\nRohit\nTCA Customer Experience</div>
            </div>
          </div>
        </div>
      `;

    case 'abandoned_1h':
      return `
        <div style="background-color: #fafafa; padding: 48px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 2px solid #000000; overflow: hidden; box-shadow: 6px 6px 0px #000000;">
            <div style="padding: 32px 32px 20px 32px; border-bottom: 2px solid #000000; background-color: #000000; color: #ffffff;">
              <div style="font-size: 14px; font-weight: 900; letter-spacing: 4px; font-family: monospace;">THE COLLABORATIVE ARCHIVE</div>
              <div style="font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #a3a3a3; margin-top: 4px; font-family: monospace;">// ABANDONED CART / 01</div>
            </div>
            <div style="padding: 32px; color: #000000; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; font-family: monospace;">Hi ${name},</p>
              <p>Just checking in. We noticed you left some premium blanks allocated in your shopping bag.</p>
              <p>Because we operate custom batch dye runs and maintain tight lab schedules, we can only guarantee reservation slots for a limited time. We've preserved your selected shades and sizing parameters in our warehouse for the next 24 hours.</p>
              
              <div style="margin: 24px 0; padding: 16px; background-color: #fffbeb; border: 1px solid #d97706; color: #b45309; font-family: monospace; font-size: 11px; text-align: center;">
                ⏳ WAREHOUSE ALLOCATION STATUS: RESERVED (24H REMAINING)
              </div>

              <div style="text-align: center; margin: 28px 0 8px 0;">
                <a href="${data.checkoutUrl || defaultCheckoutUrl}" style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 12px 28px; font-weight: 900; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; border: 2px solid #000000; font-family: monospace;">
                  RESTORE BASKET NOW
                </a>
              </div>

              <div style="margin-top: 32px; border-top: 1px solid #e4e4e7; padding-top: 24px; font-size: 13px; color: #71717a; white-space: pre-line; font-family: monospace;">Cheers,\nRohit\nTCA Support Desk</div>
            </div>
          </div>
        </div>
      `;

    case 'abandoned_24h':
      return `
        <div style="background-color: #fafafa; padding: 48px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 2px solid #000000; overflow: hidden; box-shadow: 6px 6px 0px #000000;">
            <div style="padding: 32px 32px 20px 32px; border-bottom: 2px solid #000000; background-color: #000000; color: #ffffff;">
              <div style="font-size: 14px; font-weight: 900; letter-spacing: 4px; font-family: monospace;">THE COLLABORATIVE ARCHIVE</div>
              <div style="font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #a3a3a3; margin-top: 4px; font-family: monospace;">// ABANDONED CART / 02</div>
            </div>
            <div style="padding: 32px; color: #000000; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; font-family: monospace;">Hi ${name},</p>
              <p>Let's make this simple. Here is a custom 15% recovery voucher for the blanks in your cart.</p>
              <p>If you have questions about custom garment sizing or our bulk production lead times, feel free to respond directly to this email. Copy your unique checkout code below to claim your savings. Expires in 48 hours.</p>
              
              <div style="margin: 24px 0; padding: 20px; background-color: #fffbeb; border: 2px dashed #f59e0b; text-align: center; font-family: monospace;">
                <span style="font-size: 9px; color: #b45309; letter-spacing: 2px; display: block; font-weight: bold; text-transform: uppercase; margin-bottom: 6px;">RECOVERY INCENTIVE</span>
                <strong>CODE:</strong> <span style="font-size: 18px; font-weight: bold; color: #b45309; letter-spacing: 0.5px;">${data.code || `RECOVER-15-${name.toUpperCase().replace(/[^A-Z]/g, "")}-9872`}</span>
                <span style="display: block; font-size: 9px; color: #71717a; margin-top: 6px; text-transform: uppercase;">15% EXTRA DISCOUNT • VALID FOR 48 HOURS</span>
              </div>

              <div style="text-align: center; margin: 28px 0;">
                <a href="${data.checkoutUrl || defaultCheckoutUrl}" style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 12px 28px; font-weight: 900; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; border: 2px solid #000000; font-family: monospace;">
                  RESTORE CART & SAVE
                </a>
              </div>

              <div style="margin-top: 32px; border-top: 1px solid #e4e4e7; padding-top: 24px; font-size: 13px; color: #71717a; white-space: pre-line; font-family: monospace;">Cheers,\nRohit\nTCA Support Desk</div>
            </div>
          </div>
        </div>
      `;

    case 'abandoned_48h':
      return `
        <div style="background-color: #fafafa; padding: 48px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 2px solid #000000; overflow: hidden; box-shadow: 6px 6px 0px #000000;">
            <div style="padding: 32px 32px 20px 32px; border-bottom: 2px solid #000000; background-color: #000000; color: #ffffff;">
              <div style="font-size: 14px; font-weight: 900; letter-spacing: 4px; font-family: monospace;">THE COLLABORATIVE ARCHIVE</div>
              <div style="font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #a3a3a3; margin-top: 4px; font-family: monospace;">// ABANDONED CART / 03</div>
            </div>
            <div style="padding: 32px; color: #000000; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; font-family: monospace;">Hi ${name},</p>
              <p>This is the final notice regarding the cargo reservation in your shopping session.</p>
              <p>To clear the queue and free up lab space, we have unlocked Free Worldwide Cargo Shipping for your checkout. Enter the code below during checkout to waive the shipping fee. Once expired, all items will be released back to the general inventory.</p>
              
              <div style="margin: 24px 0; padding: 20px; background-color: #f0fdf4; border: 1px dashed #16a34a; text-align: center; font-family: monospace;">
                <span style="font-size: 9px; color: #16a34a; letter-spacing: 2px; display: block; font-weight: bold; text-transform: uppercase; margin-bottom: 6px;">FREE SHIPPING INCENTIVE</span>
                <strong>CODE:</strong> <span style="font-size: 18px; font-weight: bold; color: #16a34a; letter-spacing: 0.5px;">TCA-FREESHIP</span>
                <span style="display: block; font-size: 9px; color: #71717a; margin-top: 6px; text-transform: uppercase;">FREE CARGO SHIPPING • VALID FOR 24 HOURS ONLY</span>
              </div>

              <div style="text-align: center; margin: 28px 0;">
                <a href="${data.checkoutUrl || defaultCheckoutUrl}" style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 12px 28px; font-weight: 900; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; border: 2px solid #000000; font-family: monospace;">
                  COMPLETE SECURE CHECKOUT
                </a>
              </div>

              <div style="margin-top: 32px; border-top: 1px solid #e4e4e7; padding-top: 24px; font-size: 13px; color: #71717a; white-space: pre-line; font-family: monospace;">Regards,\nRohit\nTCA Logistics Director</div>
            </div>
          </div>
        </div>
      `;

    case 'post_purchase_thanks':
      return `
        <div style="background-color: #fafafa; padding: 48px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 2px solid #000000; overflow: hidden; box-shadow: 6px 6px 0px #000000;">
            <div style="padding: 32px 32px 20px 32px; border-bottom: 2px solid #000000; background-color: #000000; color: #ffffff;">
              <div style="font-size: 14px; font-weight: 900; letter-spacing: 4px; font-family: monospace;">THE COLLABORATIVE ARCHIVE</div>
              <div style="font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #a3a3a3; margin-top: 4px; font-family: monospace;">// POST PURCHASE / 01</div>
            </div>
            <div style="padding: 32px; color: #000000; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; font-family: monospace;">Hi ${name},</p>
              <p>Your purchase order has been successfully locked in and registered in the manufacturing ledger.</p>
              <p>Thank you for choosing The Collaborative Archive. Our billing department has compiled your official digital invoice record. If you opted for a sample bank wire, please include order reference "${defaultOrderId}" in the transfer details to speed up verification.</p>
              <div style="margin: 24px 0; padding: 16px; background-color: #f4f4f5; border: 1px solid #000000; font-family: monospace; font-size: 12px; text-align: center;">
                ORDER REFERENCE ID: ${defaultOrderId}
              </div>
              <div style="margin-top: 32px; border-top: 1px solid #e4e4e7; padding-top: 24px; font-size: 13px; color: #71717a; white-space: pre-line; font-family: monospace;">Cheers,\nRohit\nTCA Lead Administrator</div>
            </div>
          </div>
        </div>
      `;

    case 'post_purchase_edu':
      return `
        <div style="background-color: #fafafa; padding: 48px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 2px solid #000000; overflow: hidden; box-shadow: 6px 6px 0px #000000;">
            <div style="padding: 32px 32px 20px 32px; border-bottom: 2px solid #000000; background-color: #000000; color: #ffffff;">
              <div style="font-size: 14px; font-weight: 900; letter-spacing: 4px; font-family: monospace;">THE COLLABORATIVE ARCHIVE</div>
              <div style="font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #a3a3a3; margin-top: 4px; font-family: monospace;">// POST PURCHASE / 02</div>
            </div>
            <div style="padding: 32px; color: #000000; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; font-family: monospace;">Hi ${name},</p>
              <p>As your garments undergo initial pre-dispatch checks, let's review care and washing procedures to preserve drape structure.</p>
              <p>Because TCA fabrics use heavyweight raw French Terry and reactive garment-dyes, we recommend washing items inside out with cold water and neutral detergent. Line dry if possible, or tumble-dry on low. Iron at minimal heat settings and avoid printed/embroidered areas. Following these rules eliminates pilling and maintains color values.</p>
              <div style="margin: 24px 0; padding: 16px; background-color: #f4f4f5; border: 1px solid #000000; font-family: monospace; font-size: 11px; line-height: 1.6;">
                💡 LAUNDERING SPECIFICATION OVERVIEW:<br/>
                • Wash Cold (Under 30°C) with similar colors<br/>
                • Turn garments inside-out to save dye layers<br/>
                • Line dry or tumble low (No bleach)
              </div>
              <div style="margin-top: 32px; border-top: 1px solid #e4e4e7; padding-top: 24px; font-size: 13px; color: #71717a; white-space: pre-line; font-family: monospace;">Cheers,\nRohit\nTCA Quality Lab</div>
            </div>
          </div>
        </div>
      `;

    case 'post_purchase_review':
      return `
        <div style="background-color: #fafafa; padding: 48px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 2px solid #000000; overflow: hidden; box-shadow: 6px 6px 0px #000000;">
            <div style="padding: 32px 32px 20px 32px; border-bottom: 2px solid #000000; background-color: #000000; color: #ffffff;">
              <div style="font-size: 14px; font-weight: 900; letter-spacing: 4px; font-family: monospace;">THE COLLABORATIVE ARCHIVE</div>
              <div style="font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #a3a3a3; margin-top: 4px; font-family: monospace;">// POST PURCHASE / 03</div>
            </div>
            <div style="padding: 32px; color: #000000; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; font-family: monospace;">Hi ${name},</p>
              <p>Your blanks should be fully settled in your studio by now. We would appreciate your factory feedback.</p>
              <p>Please share your observations regarding sizing chart alignment, French Terry drape, and color accuracy. Streetwear brand builders rely on peer reviews to source high-end materials. Simply tap the link below to write a quick review on our register page.</p>
              
              <div style="text-align: center; margin: 28px 0 8px 0;">
                <a href="${defaultCheckoutUrl}/#products" style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 12px 28px; font-weight: 900; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; border: 2px solid #000000; font-family: monospace;">
                  SUBMIT OBSERVATION REPORT
                </a>
              </div>

              <div style="margin-top: 32px; border-top: 1px solid #e4e4e7; padding-top: 24px; font-size: 13px; color: #71717a; white-space: pre-line; font-family: monospace;">Cheers,\nRohit\nTCA Client Relations</div>
            </div>
          </div>
        </div>
      `;

    case 'winback_30d':
      return `
        <div style="background-color: #fafafa; padding: 48px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 2px solid #000000; overflow: hidden; box-shadow: 6px 6px 0px #000000;">
            <div style="padding: 32px 32px 20px 32px; border-bottom: 2px solid #000000; background-color: #000000; color: #ffffff;">
              <div style="font-size: 14px; font-weight: 900; letter-spacing: 4px; font-family: monospace;">THE COLLABORATIVE ARCHIVE</div>
              <div style="font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #a3a3a3; margin-top: 4px; font-family: monospace;">// RE-ENGAGEMENT RETENTION / 30D</div>
            </div>
            <div style="padding: 32px; color: #000000; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; font-family: monospace;">Hi ${name},</p>
              <p>Our latest laboratory dye batches are officially cured and released in the catalog registry.</p>
              <p>We have added fresh seasonal items (including our modular outerwear fleece and wash-treated blank tees) to support your upcoming collection releases. Sizing slots are open. Access the wholesale portal today to reserve your capacity.</p>
              
              <div style="text-align: center; margin: 28px 0 8px 0;">
                <a href="${defaultCheckoutUrl}" style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 12px 28px; font-weight: 900; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; border: 2px solid #000000; font-family: monospace;">
                  INSPECT NEW PRODUCTION RUNS
                </a>
              </div>

              <div style="margin-top: 32px; border-top: 1px solid #e4e4e7; padding-top: 24px; font-size: 13px; color: #71717a; white-space: pre-line; font-family: monospace;">Cheers,\nRohit\nTCA Production Operations</div>
            </div>
          </div>
        </div>
      `;

    case 'winback_60d':
      return `
        <div style="background-color: #fafafa; padding: 48px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 2px solid #000000; overflow: hidden; box-shadow: 6px 6px 0px #000000;">
            <div style="padding: 32px 32px 20px 32px; border-bottom: 2px solid #000000; background-color: #000000; color: #ffffff;">
              <div style="font-size: 14px; font-weight: 900; letter-spacing: 4px; font-family: monospace;">THE COLLABORATIVE ARCHIVE</div>
              <div style="font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #a3a3a3; margin-top: 4px; font-family: monospace;">// RE-ENGAGEMENT RETENTION / 60D</div>
            </div>
            <div style="padding: 32px; color: #000000; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; font-family: monospace;">Hi ${name},</p>
              <p>We miss having your label in our manufacturing runs. Let's restart your drops with a 20% discount.</p>
              <p>To make your next collection roll-out seamless, we've set up a custom one-time code for 20% off your entire next wholesale or sample order. Copy the code below and apply it inside your cart drawer. Valid for 30 days.</p>
              
              <div style="margin: 24px 0; padding: 20px; background-color: #fffbeb; border: 2px dashed #f59e0b; text-align: center; font-family: monospace;">
                <span style="font-size: 9px; color: #b45309; letter-spacing: 2px; display: block; font-weight: bold; text-transform: uppercase; margin-bottom: 6px;">WIN-BACK INCENTIVE OFFER</span>
                <strong>CODE:</strong> <span style="font-size: 18px; font-weight: bold; color: #b45309; letter-spacing: 0.5px;">${data.code || `WINBACK-20-${name.toUpperCase().replace(/[^A-Z]/g, "")}-7261`}</span>
                <span style="display: block; font-size: 9px; color: #71717a; margin-top: 6px; text-transform: uppercase;">20% OFF TOTAL CART VALUE • VALID FOR 30 DAYS</span>
              </div>

              <div style="text-align: center; margin: 28px 0;">
                <a href="${defaultCheckoutUrl}" style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 12px 28px; font-weight: 900; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; border: 2px solid #000000; font-family: monospace;">
                  RESTORE COLLECTION INVENTORY
                </a>
              </div>

              <div style="margin-top: 32px; border-top: 1px solid #e4e4e7; padding-top: 24px; font-size: 13px; color: #71717a; white-space: pre-line; font-family: monospace;">Cheers,\nRohit\nTCA Operations Desk</div>
            </div>
          </div>
        </div>
      `;

    default:
      return '';
  }
}
