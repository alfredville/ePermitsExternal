# Backend Changes Required: Development Permit Fields

The frontend now sends four new fields when the application type is "Development Permit". The backend needs to accept, persist, and return these fields on `zerobacklogdbserver.tail2ad1a8.ts.net:8443`.

---

## Database — Add columns to `applications` table

```sql
ALTER TABLE applications ADD COLUMN IF NOT EXISTS project_classification TEXT;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS name_of_owner TEXT;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS name_of_developer TEXT;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS principal_address TEXT;
```

---

## API Endpoints — Accept and return the new fields

### 1. `POST /application`

The frontend proxy (`/api/proxy/application`) now sends this JSON body **when application type is Development Permit**:

```json
{
  "application_type": "Development Permit",
  "applicant_type": "",
  "company_name": "",
  "authorized_representative": "Juan Dela Cruz",
  "contact_number": "09123456789",
  "email_address": "juan@email.com",
  "project_name": "Sunrise Tower",
  "project_location": "Makati City",
  "region": "NCR",
  "project_classification": "Condominium",
  "name_of_owner": "John Doe",
  "name_of_developer": "ABC Developer Corp.",
  "principal_address": "123 Main St, Makati City",
  "with_oias": false,
  "status": "Draft"
}
```

**Backend must:**
- Accept all 4 new fields in the request body
- Insert them into the `applications` table
- Return the created application including the new fields

### 2. `PUT /application/:id`

Same payload structure sent by both Step 1 (save draft) and Step 3 (submit). Called from the frontend at:
- `app/(authenticated)/new-application/[type]/step1/page.tsx`
- `app/(authenticated)/new-application/[type]/step3/page.tsx`

**Backend must:**
- Accept all 4 new fields in the request body
- Update the corresponding columns in the `applications` table
- Return the updated application including the new fields

### 3. `GET /application/:id`

Called from `ApplicationFormContext.tsx` (`loadApplication`) to restore form state when editing a draft.

**Backend must:**
- Return the 4 new fields in the response so the frontend can populate the form:

```json
{
  "id": "...",
  "application_type": "Development Permit",
  "project_classification": "Condominium",
  "name_of_owner": "John Doe",
  "name_of_developer": "ABC Developer Corp.",
  "principal_address": "123 Main St, Makati City",
  ...
}
```

---

## Frontend Flow Summary

1. User selects **"Development Permit"** on the new application page
2. Step 1 shows a **different form** with fields: Region, Name of Project, Location, Project Classification, Name of Owner, Name of Developer, Principal Address, Authorized Representative, Email Address, Cellphone Number/s
3. On "Save and Continue", the frontend sends `POST /application` or `PUT /application/:id` with the 4 new fields (conditionally, only for Dev Permit)
4. User can go back to Step 1 to edit — frontend calls `GET /application/:id` and restores all fields including the new ones
5. On Step 3 submit, the frontend sends `PUT /application/:id` with status = "For Payment" including the 4 new fields
6. PDF generation (`generateApplicationPdf.ts`) overlays these fields on the `005_Application_Form.pdf` template
