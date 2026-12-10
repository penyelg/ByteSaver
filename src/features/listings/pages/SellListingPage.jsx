import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Camera, Check, ImagePlus, Image as ImageIcon, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../../lib/supabase'
import { getProfile } from '../../account/services/profileService'
import { isIdentityApproved } from '../../account/utils/verification'
import { sellerPayout } from '../../reservations/pricing'
import { MobileBrand } from '../../../components/mobile/MobileNavigation'
import ListingImageCropper from '../components/ListingImageCropper'
import ListingSpecDropdown from '../components/ListingSpecDropdown'
import { LISTING_IMAGE_ASPECT_RATIO, normalizeListingImage } from '../utils/normalizeListingImage'
import '../styles/listings.css';
import '../styles/SellListingPage.css';

const OTHER_SPEC_VALUE = '__other__';

const commonSpecOptions = {
  'CPU:socket': ['AM4', 'AM5', 'LGA 1151', 'LGA 1200', 'LGA 1700', 'LGA 1851', 'Other'],
  'GPU:vram': ['2 GB', '4 GB', '6 GB', '8 GB', '10 GB', '12 GB', '16 GB', '20 GB', '24 GB', 'Other'],
  'GPU:memory_type': ['GDDR5', 'GDDR5X', 'GDDR6', 'GDDR6X', 'GDDR7', 'Other'],
  'RAM:capacity': ['4 GB', '8 GB', '16 GB', '32 GB', '64 GB', '128 GB', 'Other'],
  'RAM:generation': ['DDR3', 'DDR4', 'DDR5', 'Other'],
  'RAM:speed': ['1600 MHz', '2133 MHz', '2400 MHz', '2666 MHz', '3200 MHz', '3600 MHz', '4800 MHz', '5600 MHz', '6000 MHz', 'Other'],
  'Motherboard:socket': ['AM4', 'AM5', 'LGA 1200', 'LGA 1700', 'LGA 1851', 'Other'],
  'Motherboard:form_factor': ['Mini-ITX', 'Micro-ATX', 'ATX', 'E-ATX', 'Other'],
  'Storage:capacity': ['120 GB', '240 GB', '256 GB', '500 GB', '512 GB', '1 TB', '2 TB', '4 TB', 'Other'],
  'Storage:storage_type': ['HDD', 'SATA SSD', 'M.2 SATA SSD', 'M.2 NVMe SSD', 'Other'],
  'Storage:interface': ['SATA III', 'M.2 SATA', 'M.2 NVMe PCIe 3.0', 'M.2 NVMe PCIe 4.0', 'M.2 NVMe PCIe 5.0', 'Other'],
  'Power Supply:wattage': ['450 W', '550 W', '650 W', '750 W', '850 W', '1000 W', 'Other'],
  'Power Supply:efficiency': ['80+ White', '80+ Bronze', '80+ Silver', '80+ Gold', '80+ Platinum', '80+ Titanium', 'Other'],
  'Power Supply:modular': ['Non-modular', 'Semi-modular', 'Fully modular', 'Other'],
  'Monitor:resolution': ['1920 × 1080 (Full HD)', '2560 × 1440 (QHD)', '3840 × 2160 (4K UHD)', 'Other'],
  'Monitor:refresh_rate': ['60 Hz', '75 Hz', '100 Hz', '120 Hz', '144 Hz', '165 Hz', '180 Hz', '240 Hz', 'Other'],
  'Peripherals:connection': ['Wired USB', 'Wireless 2.4 GHz', 'Bluetooth', 'Wired 3.5 mm', 'Other'],
};

function getSpecOptions(category, spec) {
  if (Array.isArray(spec.options) && spec.options.length > 0) return spec.options;
  return commonSpecOptions[`${category}:${spec.spec_key}`] || null;
}

// Renders the sell page and manages the form used to create a hardware listing.
export default function SellListingPage({ session, onBack }) {
  const navigate = useNavigate();
  const photoInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [form, setForm] = useState({
    brand: "",
    model: "",
    category: "",
    price: "",
    condition: "Good",
    description: "",
    image: null,
  });

  const [specs, setSpecs] = useState({});
  const [customSpecKeys, setCustomSpecKeys] = useState({});
  const [imagePreview, setImagePreview] = useState("");
  const [imageDimensions, setImageDimensions] = useState(null);
  const [cropPosition, setCropPosition] = useState({ x: 50, y: 50 });
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);
  const [selectedSpecs, setSelectedSpecs] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingSpecs, setLoadingSpecs] = useState(false);
  const [step, setStep] = useState(0);
  const cropObjectPosition = imageDimensions && imageDimensions.width / imageDimensions.height > LISTING_IMAGE_ASPECT_RATIO
    ? `${cropPosition.x}% center`
    : `center ${cropPosition.y}%`;

  useEffect(() => () => { if (imagePreview) URL.revokeObjectURL(imagePreview); }, [imagePreview]);

  useEffect(() => {
    if (step > 0) document.getElementById('sell-step-title')?.focus();
  }, [step]);

  // Load categories once, then load their spec definitions whenever the chosen category changes.
  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      if (!supabase) {
        setNotice("Supabase is not configured.");
        setLoadingCategories(false);
        return;
      }

      const { data, error } = await supabase
        .from("categories")
        .select("id, name")
        .eq("is_active", true)
        .order("name");

      if (!active) return;
      if (error) {
        setNotice(`Unable to load categories: ${error.message}`);
      } else {
        setCategories(data || []);
        setForm((current) => ({
          ...current,
          category: current.category || data?.[0]?.name || "",
        }));
      }
      setLoadingCategories(false);
    };

    loadCategories();
    return () => { active = false; };
  }, []);

  // Specification definitions describe the form; entered values are saved in listings.specs JSONB.
  useEffect(() => {
    let active = true;
    const category = categories.find((item) => item.name === form.category);

    if (!category || !supabase) {
      setSelectedSpecs([]);
      setLoadingSpecs(false);
      return () => { active = false; };
    }

    const loadSpecs = async () => {
      setLoadingSpecs(true);
      const { data, error } = await supabase
        .from("category_specifications")
        .select("spec_key, label, input_type, is_required, options, sort_order")
        .eq("category_id", category.id)
        .order("sort_order");

      if (!active) return;
      if (error) {
        setNotice(`Unable to load category specifications: ${error.message}`);
        setSelectedSpecs([]);
      } else {
        setSelectedSpecs(data || []);
      }
      setLoadingSpecs(false);
    };

    loadSpecs();
    return () => { active = false; };
  }, [categories, form.category]);

  // Updates the main listing fields and creates a preview when a product image is selected.
  const updateForm = (event) => {
    const { name, value, files } = event.target;

    if (name === "image") {
      const file = files?.[0] || null;
      event.target.value = '';
      if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        event.target.value = '';
        setNotice('Choose a JPEG, PNG, or WebP photo.');
        return;
      }
      if (file && file.size > 10 * 1024 * 1024) {
        event.target.value = '';
        setNotice('Choose a photo smaller than 10 MB.');
        return;
      }
      setForm((current) => ({ ...current, image: file }));
      setImagePreview(file ? URL.createObjectURL(file) : "");
      setImageDimensions(null);
      setCropPosition({ x: 50, y: 50 });
      setNotice('');
      return;
    }
    
    setForm((current) => ({ ...current, [name]: value }));
    if (name === "category") {
      setSpecs({});
      setCustomSpecKeys({});
    }
  };

  // Updates the category-specific technical specification fields.
  const updateSpec = (event) => {
    const { name, value } = event.target;
    setSpecs((current) => ({ ...current, [name]: value }));
  };

  const updateSpecChoice = (event) => {
    const { name, value } = event.target;
    if (value === OTHER_SPEC_VALUE) {
      setSpecs((current) => ({ ...current, [name]: '' }));
      setCustomSpecKeys((current) => ({ ...current, [name]: true }));
      return;
    }
    setCustomSpecKeys((current) => ({ ...current, [name]: false }));
    setSpecs((current) => ({ ...current, [name]: value }));
  };

  // Uploads the selected image and saves the listing details to Supabase.
  const saveListing = async (event) => {
    event.preventDefault();
    if (!supabase) return setNotice("Supabase is not configured.");
    const selectedCategory = categories.find((category) => category.name === form.category);
    if (!selectedCategory) return setNotice("Choose an available category before saving.");
    if (!form.image) { setStep(0); return setNotice('Add a product photo.'); }
    if (!form.brand.trim() || !form.model.trim() || !form.description.trim() || !Number.isFinite(Number(form.price)) || Number(form.price) <= 0 || selectedSpecs.some((spec) => spec.is_required && !String(specs[spec.spec_key] || '').trim())) {
      setStep(1);
      return setNotice('Complete the required item details before submitting.');
    }

    // Convert number inputs to JSON numbers and omit blank optional fields before saving.
    const listingSpecs = Object.fromEntries(
      selectedSpecs
        .map((spec) => [spec, specs[spec.spec_key]?.trim() ?? ""])
        .filter(([spec, value]) => value !== "")
        .map(([spec, value]) => [
          spec.spec_key,
          spec.input_type === "number" ? Number(value) : value,
        ]),
    );

    setSaving(true);

    try {
      const eligibility = await getProfile(session.user.id);
      if (eligibility.error) throw eligibility.error;
      if (!isIdentityApproved(eligibility.data)) throw new Error('Administrator identity approval is required before selling.');
      const normalizedImage = await normalizeListingImage(form.image, cropPosition);
      const imagePath = `${session.user.id}/${crypto.randomUUID()}.jpg`;

      const upload = await supabase.storage
        .from("listing-images")
        .upload(imagePath, normalizedImage, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (upload.error) throw upload.error;

      const imageUrl = supabase.storage
        .from("listing-images")
        .getPublicUrl(imagePath).data.publicUrl;

      const { error } = await supabase.from("listings").insert({
        seller_id: session.user.id,
        brand: form.brand.trim(),
        model: form.model.trim(),
        category: form.category,
        category_id: selectedCategory.id,
        price: Number(form.price),
        condition: form.condition,
        description: form.description.trim(),
        image_url: imageUrl,
        specs: listingSpecs,
      });
      if (error) throw error;
      navigate('/listings/manage', { state: { listingSubmitted: true }, replace: true });
    } catch (error) {
      setNotice(`Unable to save listing: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className={`sell-page${step === 2 ? ' sell-page--review' : ''}`}>
      <MobileBrand />
      <button className="back-button" type="button" onClick={onBack}>
        <ArrowLeft aria-hidden="true" /> BACK TO MARKETPLACE
      </button>
      <section className="sell-page-panel">
        <div className="sell-page-heading">
          <div>
            <span className="sell-step-kicker">STEP {String(step + 1).padStart(2, '0')} <i /> 03</span>
            <h1 id="sell-step-title" tabIndex={-1}>{['Sell an item', 'Item details', 'Review your listing'][step]}</h1>
            <p>{['Add a clear photo of the item.', 'Enter the brand, model, category, and price.', 'Review the details before submitting.'][step]}</p>
          </div>
          <span className="sell-page-status">● READY TO LIST</span>
        </div>
        <ol className="shop-form-steps" aria-label="Listing progress">{['Photo', 'Details', 'Review'].map((label, index) => <li key={label} aria-current={step === index ? 'step' : undefined} data-complete={step > index}><span>{step > index ? <Check aria-hidden="true" /> : index + 1}</span>{label}</li>)}</ol>
        {notice && (
          <div className="sell-notice sell-notice--error" role="alert">{notice}</div>
        )}
        <form className="listing-form shop-listing-wizard" onSubmit={(event) => {
          if (step < 2) { event.preventDefault(); setNotice(''); setStep((current) => current + 1); }
          else saveListing(event);
        }}>
          <fieldset className="shop-form-stage" hidden={step !== 0} disabled={step !== 0 || saving}>
          <legend className="shop-sr-only">Product photo</legend>
          <div className="listing-form-wide shop-photo-upload">
            <ImagePlus aria-hidden="true" />
            <strong>{imagePreview ? 'Change product photo' : 'Add a product photo'}</strong>
            <div className="shop-photo-actions">
              <button type="button" className="shop-secondary" onClick={() => photoInputRef.current?.click()}><ImageIcon aria-hidden="true" size={17} />Choose file</button>
              <button type="button" className="shop-secondary" onClick={() => cameraInputRef.current?.click()}><Camera aria-hidden="true" size={17} />Use camera</button>
            </div>
            <input ref={photoInputRef} className="shop-photo-file-input" name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={updateForm} aria-label="Choose a product photo" />
            <input ref={cameraInputRef} className="shop-photo-file-input" name="image" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={updateForm} aria-label="Take a product photo with the camera" />
            <small>Use a clear, well-lit photo. We’ll crop it to 1200 × 900 px (4:3) for the marketplace.</small>
          </div>
          {imagePreview && (
            <div className="image-preview listing-form-wide">
              <ListingImageCropper src={imagePreview} dimensions={imageDimensions} position={cropPosition} onPositionChange={setCropPosition} onImageLoad={setImageDimensions} />
            </div>
          )}
          {imageDimensions && Math.abs(imageDimensions.width / imageDimensions.height - LISTING_IMAGE_ASPECT_RATIO) > 0.01 && (
            <p className="shop-photo-framing listing-form-wide">Tap Adjust crop to move the photo within the frame. Tap Done cropping when finished to return to normal page scrolling.</p>
          )}
          <p className="shop-help listing-form-wide">Show the item’s condition. Add details about wear and included accessories on the next step.</p>
          </fieldset>
          <fieldset className="shop-form-stage" hidden={step !== 1} disabled={step !== 1 || saving}>
          <legend className="shop-sr-only">Item details</legend>
          <label>
            Brand
            <input
              name="brand"
              value={form.brand}
              onChange={updateForm}
              required
              placeholder="e.g. AMD"
            />
          </label>
          <label>
            Model
            <input
              name="model"
              value={form.model}
              onChange={updateForm}
              required
              placeholder="e.g. Ryzen 5 5600X"
            />
          </label>
          <label>
            Category
            <ListingSpecDropdown name="category" value={form.category} placeholder="Choose a category" options={categories.map((category) => ({ value: category.name, label: category.name }))} onChange={updateForm} required disabled={loadingCategories || categories.length === 0} />
          </label>
          <label>
            Price (₱)
            <input
              name="price"
              type="number"
              min="1"
              step="0.01"
              value={form.price}
              onChange={updateForm}
              required
              placeholder="5850"
            />
            <small>Your entered price is the buyer’s total. ByteSaver receives 5% from that price; you receive the remaining 95%. The fee is not added on top.</small>
          </label>
          <label>
            Condition
            <ListingSpecDropdown name="condition" value={form.condition} placeholder="Choose condition" options={['Like new', 'Excellent', 'Good', 'Fair'].map((condition) => ({ value: condition, label: condition }))} onChange={updateForm} />
          </label>

          {selectedSpecs.map((spec) => (
            <div className="listing-spec-field" key={spec.spec_key}>
              <label htmlFor={`spec-${spec.spec_key}`}>{spec.label}</label>
              {getSpecOptions(form.category, spec) || spec.input_type === "select" ? (
                <>
                <ListingSpecDropdown
                  name={spec.spec_key}
                  value={customSpecKeys[spec.spec_key] ? OTHER_SPEC_VALUE : (specs[spec.spec_key] || "")}
                  placeholder={`Choose ${spec.label.toLowerCase()}`}
                  options={[
                    ...(getSpecOptions(form.category, spec) || []).filter((option) => option !== 'Other').map((option) => ({ value: option, label: option })),
                    { value: OTHER_SPEC_VALUE, label: 'Other / not listed' },
                  ]}
                  onChange={updateSpecChoice}
                />
                {customSpecKeys[spec.spec_key] && <input id={`spec-${spec.spec_key}`} name={spec.spec_key} type="text" value={specs[spec.spec_key] || ""} onChange={updateSpec} required={spec.is_required} placeholder={`Enter ${spec.label.toLowerCase()}`} />}
                </>
              ) : (
                <input
                  id={`spec-${spec.spec_key}`}
                  name={spec.spec_key}
                  type={spec.input_type === "number" ? "number" : "text"}
                  value={specs[spec.spec_key] || ""}
                  onChange={updateSpec}
                  required={spec.is_required}
                />
              )}
            </div>
          ))}
          
          <label className="listing-form-wide">
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={updateForm}
              required
              rows="5"
              placeholder="Describe usage, testing, included accessories, and flaws."
            />
          </label>
          </fieldset>
          {step === 2 && <div className="shop-listing-review listing-form-wide">
            <img src={imagePreview} alt={`${form.brand} ${form.model}`} style={{ objectPosition: cropObjectPosition }} />
            <h2>{form.brand} {form.model}</h2><strong className="shop-review-price">₱{Number(form.price).toLocaleString('en-PH')}</strong>
            <p>Your price is the buyer’s total, including the 5% ByteSaver fee. Your payout is the remaining 95%: ₱{sellerPayout(form.price).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.</p>
            <dl className="shop-costs"><div><dt>Category</dt><dd>{form.category}</dd></div><div><dt>Condition</dt><dd>{form.condition}</dd></div>{selectedSpecs.filter((spec) => specs[spec.spec_key]).map((spec) => <div key={spec.spec_key}><dt>{spec.label}</dt><dd>{specs[spec.spec_key]}</dd></div>)}</dl>
            <p className="shop-review-description">{form.description}</p>
            <div className="shop-review-notice"><ShieldCheck aria-hidden="true" /><p><strong>Ready for review</strong>An administrator will check your listing before it appears in Browse.</p></div>
            <p className="shop-help">By submitting, you agree to accept reservations. During a confirmed hold, buyers can see your profile phone number. The 5% reservation fee comes out of your listed price; the buyer pays the remaining 95% directly to you.</p>
          </div>}
          <div className="shop-form-actions listing-form-wide">
            {step > 0 && <button className="shop-secondary" type="button" disabled={saving} onClick={() => { setNotice(''); setStep((current) => current - 1); }}>Back</button>}
            <button key={step} className="publish-button" type="submit" disabled={saving || loadingCategories || loadingSpecs || categories.length === 0}>
              {loadingCategories ? 'Loading categories…' : loadingSpecs ? 'Loading specs…' : saving ? 'Submitting…' : ['Continue to details', 'Review listing', 'Submit for approval'][step]}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
