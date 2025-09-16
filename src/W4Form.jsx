import React from 'react';

const W4Form = ({ taxFormData, handleTaxFormDataChange }) => {
  return (
    <div className="space-y-8">
      {/* Form Header */}
      <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-lg border border-blue-200 dark:border-blue-800">
        <h3 className="text-xl font-bold text-blue-900 dark:text-blue-100 mb-2">
          Form W-4 (2025) - Employee's Withholding Certificate
        </h3>
        <p className="text-blue-700 dark:text-blue-300 text-sm">
          Complete this form so that your employer can withhold the correct federal income tax from your pay.
        </p>
      </div>

      {/* Step 1: Personal Information */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
          <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">1</span>
          Personal Information
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              First name and middle initial
            </label>
            <input
              type="text"
              value={taxFormData.w4FirstName || ''}
              onChange={(e) => handleTaxFormDataChange('w4FirstName', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Last name
            </label>
            <input
              type="text"
              value={taxFormData.w4LastName || ''}
              onChange={(e) => handleTaxFormDataChange('w4LastName', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Address (Number and street)
            </label>
            <input
              type="text"
              value={taxFormData.w4Address || ''}
              onChange={(e) => handleTaxFormDataChange('w4Address', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              City or town, state, and ZIP code
            </label>
            <input
              type="text"
              value={taxFormData.w4CityStateZip || ''}
              onChange={(e) => handleTaxFormDataChange('w4CityStateZip', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Social security number
            </label>
            <input
              type="text"
              value={taxFormData.w4SSN || ''}
              onChange={(e) => handleTaxFormDataChange('w4SSN', e.target.value)}
              placeholder="XXX-XX-XXXX"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>
        
        <div className="mt-4">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Filing Status (Check one):</p>
          <div className="space-y-2">
            {[
              { value: 'single', label: 'Single or Married filing separately' },
              { value: 'marriedJointly', label: 'Married filing jointly or Qualifying surviving spouse' },
              { value: 'headOfHousehold', label: 'Head of household (Check only if you\'re unmarried and pay more than half the costs of keeping up a home for yourself and a qualifying individual)' }
            ].map((status) => (
              <label key={status.value} className="flex items-start space-x-3">
                <input
                  type="radio"
                  name="filingStatus"
                  value={status.value}
                  checked={taxFormData.w4FilingStatus === status.value}
                  onChange={(e) => handleTaxFormDataChange('w4FilingStatus', e.target.value)}
                  className="mt-1 w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">{status.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Step 2: Multiple Jobs or Spouse Works */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
          <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">2</span>
          Multiple Jobs or Spouse Works
        </h4>
        
        <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800 mb-4">
          <p className="text-sm text-yellow-700 dark:text-yellow-300">
            Complete this step if you (1) hold more than one job at a time, or (2) are married filing jointly and your spouse also works. The correct amount of withholding depends on income earned from all of these jobs.
          </p>
        </div>
        
        <div className="space-y-4">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Do any of the following apply to you?
          </p>
          
          <div className="space-y-3">
            <label className="flex items-start space-x-3">
              <input
                type="checkbox"
                checked={taxFormData.w4MultipleJobs || false}
                onChange={(e) => handleTaxFormDataChange('w4MultipleJobs', e.target.checked)}
                className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                <strong>Option (a):</strong> Use the estimator at www.irs.gov/W4App for most accurate withholding for this step (and steps 3–4). If you or your spouse have self-employment income, use this option.
              </span>
            </label>
            
            <label className="flex items-start space-x-3">
              <input
                type="checkbox"
                checked={taxFormData.w4TwoJobs || false}
                onChange={(e) => handleTaxFormDataChange('w4TwoJobs', e.target.checked)}
                className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                <strong>Option (b):</strong> If there are only two jobs total, you may check this box. Do the same on Form W-4 for the other job. This option is generally more accurate than option (c).
              </span>
            </label>
            
            <div className="space-y-2">
              <label className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  checked={taxFormData.w4ThreeOrMoreJobs || false}
                  onChange={(e) => handleTaxFormDataChange('w4ThreeOrMoreJobs', e.target.checked)}
                  className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  <strong>Option (c):</strong> If there are three or more jobs total, or if you or your spouse have self-employment income, enter an amount for extra withholding below.
                </span>
              </label>
              
              {taxFormData.w4ThreeOrMoreJobs && (
                <div className="ml-7">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Extra withholding amount (per pay period)
                  </label>
                  <input
                    type="number"
                    value={taxFormData.w4ExtraWithholding || ''}
                    onChange={(e) => handleTaxFormDataChange('w4ExtraWithholding', e.target.value)}
                    placeholder="0.00"
                    className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Step 3: Claim Dependents */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
          <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">3</span>
          Claim Dependents
        </h4>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              If your total income will be $200,000 or less ($400,000 or less if married filing jointly):
            </label>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Multiply the number of qualifying children under age 17 by $2,000 ►
            </p>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                value={taxFormData.w4QualifyingChildren || ''}
                onChange={(e) => {
                  const children = parseInt(e.target.value) || 0;
                  handleTaxFormDataChange('w4QualifyingChildren', e.target.value);
                  handleTaxFormDataChange('w4ChildrenCredit', children * 2000);
                }}
                placeholder="0"
                className="w-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
              <span className="text-sm text-gray-600 dark:text-gray-400">children × $2,000 = $</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {taxFormData.w4ChildrenCredit || 0}
              </span>
            </div>
          </div>
          
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Multiply the number of other dependents by $500 ►
            </p>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                value={taxFormData.w4OtherDependents || ''}
                onChange={(e) => {
                  const dependents = parseInt(e.target.value) || 0;
                  handleTaxFormDataChange('w4OtherDependents', e.target.value);
                  handleTaxFormDataChange('w4OtherDependentsCredit', dependents * 500);
                }}
                placeholder="0"
                className="w-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
              <span className="text-sm text-gray-600 dark:text-gray-400">dependents × $500 = $</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {taxFormData.w4OtherDependentsCredit || 0}
              </span>
            </div>
          </div>
          
          <div className="border-t pt-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Add the amounts above for dependents ►
              </span>
              <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                ${(taxFormData.w4ChildrenCredit || 0) + (taxFormData.w4OtherDependentsCredit || 0)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Step 4: Other Adjustments */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
          <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">4</span>
          Other Adjustments
        </h4>
        
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              (a) Other income (not from jobs)
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
              If you want tax withheld for other income you expect this year that won't have withholding, enter the amount of other income here. This may include interest, dividends, and retirement income.
            </p>
            <input
              type="number"
              value={taxFormData.w4OtherIncome || ''}
              onChange={(e) => handleTaxFormDataChange('w4OtherIncome', e.target.value)}
              placeholder="0.00"
              className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              (b) Deductions
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
              If you expect to claim deductions other than the standard deduction and want to reduce your withholding, use the Deductions Worksheet on page 3 and enter the result here.
            </p>
            <input
              type="number"
              value={taxFormData.w4Deductions || ''}
              onChange={(e) => handleTaxFormDataChange('w4Deductions', e.target.value)}
              placeholder="0.00"
              className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              (c) Extra withholding
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
              Enter any additional tax you want withheld each pay period.
            </p>
            <input
              type="number"
              value={taxFormData.w4ExtraWithholdingStep4 || ''}
              onChange={(e) => handleTaxFormDataChange('w4ExtraWithholdingStep4', e.target.value)}
              placeholder="0.00"
              className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Step 5: Sign Here */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
          <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">5</span>
          Sign Here
        </h4>
        
        <div className="space-y-4">
          <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800">
            <p className="text-sm text-yellow-700 dark:text-yellow-300">
              <strong>Under penalties of perjury,</strong> I declare that this certificate, to the best of my knowledge and belief, is true, correct, and complete.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Employee's signature (Required)
              </label>
              <input
                type="text"
                value={taxFormData.w4Signature || ''}
                onChange={(e) => handleTaxFormDataChange('w4Signature', e.target.value)}
                placeholder="Type your full name to sign"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Date
              </label>
              <input
                type="date"
                value={taxFormData.w4Date || ''}
                onChange={(e) => handleTaxFormDataChange('w4Date', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
          
          <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
            <p className="text-sm text-red-700 dark:text-red-300">
              <strong>Important:</strong> By typing your name above, you are providing an electronic signature that has the same legal effect as a handwritten signature.
            </p>
          </div>
        </div>
      </div>

      {/* Employer Use Only */}
      <div className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg border border-gray-300 dark:border-gray-600">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
          For Employer Use Only
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600 dark:text-gray-400">
          <div>
            <label className="block font-medium mb-1">Employer's name and address</label>
            <div className="border border-gray-300 dark:border-gray-600 rounded p-2 min-h-[60px] bg-white dark:bg-gray-800"></div>
          </div>
          <div>
            <label className="block font-medium mb-1">First date of employment</label>
            <div className="border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-800"></div>
          </div>
          <div>
            <label className="block font-medium mb-1">Employer identification number (EIN)</label>
            <div className="border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-800"></div>
          </div>
        </div>
      </div>

      {/* Alternative: PDF Download Option */}
      <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-lg border border-blue-200 dark:border-blue-800">
        <div className="flex items-start space-x-3">
          <span className="text-blue-600 dark:text-blue-400 text-xl">📄</span>
          <div>
            <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2">
              Prefer the Official PDF Form?
            </h4>
            <p className="text-sm text-blue-700 dark:text-blue-300 mb-3">
              You can still download and fill out the official IRS W-4 form if you prefer.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href="/forms/w4.pdf"
                download="W4-Form-2025.pdf"
                className="inline-flex items-center btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                📥 Download W-4 PDF
              </a>
              <button
                onClick={() => window.open('/forms/w4.pdf', '_blank')}
                className="inline-flex items-center btn-override px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium focus:bg-green-700 active:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                🖥️ View PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default W4Form;
