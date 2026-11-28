/**
 * Shippo / EasyPost Carrier Telemetry Simulator and Parser
 */

export interface CarrierCheckpoint {
  timestamp: string;
  status: string;
  location: string;
  detail: string;
}

export interface CarrierTrackingResult {
  carrier: string;
  trackingNumber: string;
  status: 'pending' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'cancelled';
  checkpoints: CarrierCheckpoint[];
}

export function parseCarrier(trackingNumber: string): string {
  const code = trackingNumber.toUpperCase().trim();
  if (code.startsWith('DHL')) return 'DHL Express';
  if (code.startsWith('FDX') || code.startsWith('FEDEX')) return 'FedEx';
  if (code.startsWith('UPS')) return 'UPS';
  return 'Standard B2B Carrier';
}

export function generateTrackingTimeline(trackingNumber: string, statusInput?: string): CarrierTrackingResult {
  const carrier = parseCarrier(trackingNumber);
  const code = trackingNumber.toUpperCase().trim();
  
  // Choose status automatically unless specified
  let status: CarrierTrackingResult['status'] = 'in_transit';
  if (statusInput) {
    status = statusInput as any;
  } else if (code.endsWith('DL') || code.includes('DELIVERED')) {
    status = 'delivered';
  } else if (code.endsWith('OD') || code.includes('OUT')) {
    status = 'out_for_delivery';
  } else if (code.endsWith('CA') || code.includes('CANCEL')) {
    status = 'cancelled';
  } else if (code.endsWith('PE') || code.includes('PENDING')) {
    status = 'pending';
  }

  const checkpoints: CarrierCheckpoint[] = [];
  const now = new Date();
  
  const formatTime = (offsetHours: number) => {
    const d = new Date(now.getTime() - offsetHours * 60 * 60 * 1000);
    return d.toLocaleString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  if (status === 'pending') {
    checkpoints.push({
      timestamp: formatTime(0),
      status: 'Label Created',
      location: 'TCA Facility - Berlin, DE',
      detail: 'Garment manufacturing complete. Shipping labels generated, awaiting pickup.'
    });
  } else if (status === 'in_transit') {
    checkpoints.push({
      timestamp: formatTime(0),
      status: 'In Transit',
      location: 'Customs Clearance Hub',
      detail: 'Commercial customs paperwork processed and approved. En route to destination.'
    });
    checkpoints.push({
      timestamp: formatTime(12),
      status: 'Departed Sorting Facility',
      location: 'Frankfurt Sorting Hub, DE',
      detail: 'Shipment has departed Frankfurt logistics center.'
    });
    checkpoints.push({
      timestamp: formatTime(36),
      status: 'Package Picked Up',
      location: 'TCA Facility - Berlin, DE',
      detail: 'Carrier picked up bulk garment box shipments from origin.'
    });
  } else if (status === 'out_for_delivery') {
    checkpoints.push({
      timestamp: formatTime(0),
      status: 'Out for Delivery',
      location: 'Local Delivery Terminal',
      detail: 'Garments loaded onto local delivery vehicle for final door drop.'
    });
    checkpoints.push({
      timestamp: formatTime(6),
      status: 'Arrived at Local Terminal',
      location: 'Local Delivery Terminal',
      detail: 'Package arrived at final regional sorting facility.'
    });
    checkpoints.push({
      timestamp: formatTime(24),
      status: 'Customs Cleared',
      location: 'Regional Airport Terminal',
      detail: 'Customs cleared and package handed off to regional B2B courier.'
    });
    checkpoints.push({
      timestamp: formatTime(48),
      status: 'Picked Up',
      location: 'TCA Facility - Berlin, DE',
      detail: 'Shipping label scanned. Package pickup completed.'
    });
  } else if (status === 'delivered') {
    checkpoints.push({
      timestamp: formatTime(0),
      status: 'Delivered & Signed',
      location: 'Client HQ / Warehouse Dock',
      detail: 'Garment cartons successfully delivered. Signed by receiving manager.'
    });
    checkpoints.push({
      timestamp: formatTime(4),
      status: 'Out for Delivery',
      location: 'Local Delivery Terminal',
      detail: 'Garments loaded onto local vehicle for final door drop.'
    });
    checkpoints.push({
      timestamp: formatTime(18),
      status: 'In Transit',
      location: 'Frankfurt Sorting Hub, DE',
      detail: 'Commercial customs paperwork processed.'
    });
    checkpoints.push({
      timestamp: formatTime(72),
      status: 'Picked Up',
      location: 'TCA Facility - Berlin, DE',
      detail: 'B2B order cartons picked up from factory origin.'
    });
  } else {
    checkpoints.push({
      timestamp: formatTime(0),
      status: 'Shipment Cancelled',
      location: 'Logistics Center',
      detail: 'Logistics request aborted. Please contact support.'
    });
  }

  return {
    carrier,
    trackingNumber: code,
    status,
    checkpoints
  };
}
