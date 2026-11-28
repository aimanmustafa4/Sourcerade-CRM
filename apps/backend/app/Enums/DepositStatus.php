<?php

namespace App\Enums;

enum DepositStatus: string
{
    case NotRequested = 'not_requested';
    case Requested = 'requested';
    case Paid = 'paid';
}
