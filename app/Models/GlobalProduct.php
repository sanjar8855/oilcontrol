<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GlobalProduct extends Model
{
    /**
     * Tizim so'mda ishlaydi: prays-listlardagi dollar narxlar katalogga shu
     * kurs bo'yicha so'mga o'girilib yoziladi (06.12.2026 da belgilangan).
     * Dollar faqat ta'minotchi bilan hisob-kitob uchun.
     */
    public const USD_RATE = 12070;

    /** Dollar narxni so'mga o'giradi va 100 so'mga yaxlitlaydi. */
    public static function usdToUzs(float $usd): float
    {
        return round($usd * self::USD_RATE / 100) * 100;
    }

    /**
     * "Xato" mahsulotlar uchun brend: keraksiz/noto'g'ri yozuvlar shu yerga yig'iladi.
     * Ular kategoriyalarda ko'rinmaydi va moshinalarga bog'lanmaydi; kerak bo'lsa
     * haqiqiy brendga o'tkaziladi va shundan keyin kategoriyada chiqadi.
     */
    public const XATO_BRAND = 'XATO';

    /** XATO brendidagi mahsulotlarni chiqarib tashlaydi (brendsizlar qoladi). */
    public function scopeWithoutXato($query)
    {
        $column = $query->getModel()->qualifyColumn('brand_id');

        return $query->where(fn ($q) => $q->whereNull($column)
            ->orWhereNotIn($column, Brand::where('name', self::XATO_BRAND)->select('id')));
    }

    protected $fillable = [
        'global_category_id',
        'brand_id',
        'name',
        'sku',
        'description',
        'unit',
        'barcode',
        'is_active',
        'product_type',
        'viscosity',
        'oil_base',
        'api_spec',
        'volume_liters',
        'pack_qty',
        'supplier_code',
        'oem_code',
        'fits_models',
        'source',
        'image_url',
        'recommended_price',
        'currency',
        'price_updated_at',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'volume_liters' => 'decimal:3',
        'recommended_price' => 'decimal:2',
        'price_updated_at' => 'datetime',
    ];

    public function globalCategory(): BelongsTo
    {
        return $this->belongsTo(GlobalCategory::class);
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    public function carModels(): BelongsToMany
    {
        return $this->belongsToMany(CarModel::class, 'car_model_global_products')
            ->withPivot('quantity')
            ->withTimestamps();
    }
}
