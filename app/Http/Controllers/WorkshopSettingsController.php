<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** Kompaniya (joriy ustaxona) sozlamalari — hozircha cashback foizi. */
class WorkshopSettingsController extends Controller
{
    public function edit(Request $request): Response
    {
        $workshop = $request->user()->currentWorkshop();

        return Inertia::render('WorkshopSettings/Edit', [
            'settings' => [
                'cashback_percent' => (float) $workshop->cashback_percent,
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'cashback_percent' => 'required|numeric|min:0|max:100',
        ]);

        $request->user()->currentWorkshop()->update($validated);

        return redirect()->route('workshop-settings.edit')->with('success', 'Sozlamalar saqlandi');
    }
}
