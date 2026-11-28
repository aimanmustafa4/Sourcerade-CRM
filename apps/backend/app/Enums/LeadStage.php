<?php

namespace App\Enums;

enum LeadStage: string
{
    case New = 'new';
    case Contacted = 'contacted';
    case Replied = 'replied';
    case FormSent = 'form_sent';
    case FormFilled = 'form_filled';
    case DepositPaid = 'deposit_paid';
    case Sourcing = 'sourcing';
    case CvsDelivered = 'cvs_delivered';
    case Pilot = 'pilot';
    case Won = 'won';
    case Lost = 'lost';
    case Nurture = 'nurture';

    public function label(): string
    {
        return match ($this) {
            self::New => 'New',
            self::Contacted => 'Contacted',
            self::Replied => 'Replied',
            self::FormSent => 'Form sent',
            self::FormFilled => 'Form filled',
            self::DepositPaid => 'Deposit paid',
            self::Sourcing => 'Sourcing',
            self::CvsDelivered => 'CVs delivered',
            self::Pilot => 'Pilot',
            self::Won => 'Won',
            self::Lost => 'Lost',
            self::Nurture => 'Nurture',
        };
    }

    public function position(): int
    {
        return match ($this) {
            self::New => 1,
            self::Contacted => 2,
            self::Replied => 3,
            self::FormSent => 4,
            self::FormFilled => 5,
            self::DepositPaid => 6,
            self::Sourcing => 7,
            self::CvsDelivered => 8,
            self::Pilot => 9,
            self::Won => 10,
            self::Lost => 11,
            self::Nurture => 12,
        };
    }

    public function isActive(): bool
    {
        return ! in_array($this, [self::Won, self::Lost, self::Nurture], true);
    }
}
